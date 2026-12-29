const view = { data: null, selectedId: null };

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
  document.getElementById('rank-panel').innerHTML =
    '<h2>Ranked ideas</h2>' +
    rows.map((row, index) => {
      const active = row.idea.id === view.selectedId ? ' active' : '';
      return '<button class="idea-btn' + active + '" data-id="' + row.idea.id + '"><strong>' + (index + 1) + '. ' + row.idea.name + '</strong><div class="muted">' + row.total + ' / 100</div></button>';
    }).join('');
}

function renderDetail() {
  const idea = view.data.ideas.find((entry) => entry.id === view.selectedId);
  if (!idea) {
    document.getElementById('detail-panel').innerHTML = '<p>Add an idea to begin.</p>';
    return;
  }
  const total = totalFor(idea, view.data.criteria);
  const rows = view.data.criteria.map((criterion) => {
    const current = idea.scores[criterion.id];
    const pips = [1, 2, 3, 4, 5].map((score) => {
      const on = score === current ? ' on' : '';
      return '<button type="button" class="' + on + '" data-criterion="' + criterion.id + '" data-score="' + score + '">' + score + '</button>';
    }).join('');
    return '<div class="score-row"><header><strong>' + criterion.label + '</strong><span>' + Math.round(criterion.weight * 100) + '%</span></header><div class="hint">' + criterion.hint + '</div><div class="pips">' + pips + '</div></div>';
  }).join('');
  document.getElementById('detail-panel').innerHTML =
    '<p class="eyebrow">Selected idea</p>' +
    '<h2>' + idea.name + '</h2>' +
    '<p>' + idea.pitch + '</p>' +
    '<p class="muted">Audience: ' + idea.audience + '</p>' +
    '<div class="total">' + total + ' / 100</div>' +
    rows;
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
