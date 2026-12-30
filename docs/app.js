const view = { data: null, selectedId: null };

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function totalFor(idea, criteria) {
  const weighted = criteria.reduce((sum, criterion) => {
    return sum + (Number(idea.scores[criterion.id]) || 0) * criterion.weight;
  }, 0);
  return Math.round((weighted / 5) * 100);
}

function ranked(data) {
  return data.ideas
    .map((idea) => ({ idea, total: totalFor(idea, data.criteria) }))
    .sort((a, b) => b.total - a.total);
}

async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
}

function renderRank() {
  const rows = ranked(view.data);
  if (!view.selectedId && rows[0]) view.selectedId = rows[0].idea.id;
  const list = rows.map((row, index) => {
    const active = row.idea.id === view.selectedId ? ' active' : '';
    return (
      '<button type="button" class="idea-btn' + active + '" data-id="' + escapeHtml(row.idea.id) + '">' +
        '<span class="rank-num">' + (index + 1) + '</span>' +
        '<span class="rank-copy">' +
          '<strong>' + escapeHtml(row.idea.name) + '</strong>' +
          '<span class="score-bar" aria-hidden="true"><span style="width:' + row.total + '%"></span></span>' +
        '</span>' +
        '<span class="rank-score">' + row.total + '</span>' +
      '</button>'
    );
  }).join('');
  document.getElementById('rank-panel').innerHTML =
    '<div class="panel-head"><h2>Ranked ideas</h2><p class="muted">' + rows.length + ' on the board</p></div>' +
    (rows.length ? '<div class="rank-list">' + list + '</div>' : '<p class="empty-state">No ideas yet. Add one above.</p>');
}

function renderDetail() {
  const idea = view.data.ideas.find((entry) => entry.id === view.selectedId);
  if (!idea) {
    document.getElementById('detail-panel').innerHTML = '<p class="empty-state">Add an idea to begin.</p>';
    return;
  }
  const total = totalFor(idea, view.data.criteria);
  const rows = view.data.criteria.map((criterion) => {
    const current = idea.scores[criterion.id];
    const pips = [1, 2, 3, 4, 5].map((score) => {
      const on = score === current ? ' on' : '';
      return '<button type="button" class="' + on + '" data-criterion="' + escapeHtml(criterion.id) + '" data-score="' + score + '" aria-pressed="' + (score === current ? 'true' : 'false') + '">' + score + '</button>';
    }).join('');
    return (
      '<div class="score-row">' +
        '<header><strong>' + escapeHtml(criterion.label) + '</strong><span class="weight-pill">' + Math.round(criterion.weight * 100) + '%</span></header>' +
        '<p class="hint">' + escapeHtml(criterion.hint) + '</p>' +
        '<div class="pips" role="group" aria-label="' + escapeHtml(criterion.label) + ' score">' + pips + '</div>' +
      '</div>'
    );
  }).join('');
  document.getElementById('detail-panel').innerHTML =
    '<div class="detail-hero">' +
      '<div>' +
        '<p class="eyebrow">Selected idea</p>' +
        '<h2>' + escapeHtml(idea.name) + '</h2>' +
        '<p class="pitch">' + escapeHtml(idea.pitch) + '</p>' +
        '<p class="audience-chip">Audience: ' + escapeHtml(idea.audience) + '</p>' +
      '</div>' +
      '<div class="score-badge">' +
        '<span class="total-label">Weighted total</span>' +
        '<div class="total"><span class="total-value">' + total + '</span><span class="total-max">/ 100</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="criteria-list">' + rows + '</div>';
}

function render() {
  renderRank();
  renderDetail();
}

async function load() {
  view.data = await api('/api/state');
  render();
}

document.addEventListener('click', async (event) => {
  const ideaBtn = event.target.closest('.idea-btn');
  if (ideaBtn) {
    view.selectedId = ideaBtn.dataset.id;
    render();
    return;
  }
  const pip = event.target.closest('.pips button');
  if (pip) {
    view.data = await api('/api/ideas/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: view.selectedId,
        criterionId: pip.dataset.criterion,
        score: Number(pip.dataset.score),
      }),
    });
    render();
  }
});

document.getElementById('add-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  view.data = await api('/api/ideas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: form.name.value,
      audience: form.audience.value,
      pitch: form.pitch.value,
    }),
  });
  view.selectedId = view.data.ideas[view.data.ideas.length - 1].id;
  form.reset();
  render();
});

document.getElementById('reset-btn').addEventListener('click', async () => {
  view.data = await api('/api/reset', { method: 'POST' });
  view.selectedId = null;
  render();
});

load().catch((err) => {
  document.getElementById('detail-panel').textContent = err.message;
});
