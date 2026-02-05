const state = {
  projectId: '',
  project: {
    timeline: { tracks: { video: [] } },
    media: []
  },
  selectedMediaId: null
};

const socket = io();

const els = {
  projectId: document.getElementById('projectId'),
  loadProject: document.getElementById('loadProject'),
  saveProject: document.getElementById('saveProject'),
  uploadInput: document.getElementById('uploadInput'),
  mediaUrl: document.getElementById('mediaUrl'),
  importUrl: document.getElementById('importUrl'),
  pixabayQuery: document.getElementById('pixabayQuery'),
  searchPixabay: document.getElementById('searchPixabay'),
  mediaList: document.getElementById('mediaList'),
  addClip: document.getElementById('addClip'),
  trimStart: document.getElementById('trimStart'),
  trimEnd: document.getElementById('trimEnd'),
  timeline: document.getElementById('timeline'),
  preview: document.getElementById('preview'),
  status: document.getElementById('status')
};

const setStatus = (text) => {
  els.status.textContent = text;
};

const ensureProject = () => {
  if (!state.project.timeline?.tracks) {
    state.project.timeline = { tracks: { video: [], audio: [], overlay: [] }, duration: 0, fps: 30 };
  }
  if (!state.project.media) {
    state.project.media = [];
  }
};

const renderMedia = () => {
  els.mediaList.innerHTML = '';
  for (const item of state.project.media) {
    const li = document.createElement('li');
    li.textContent = `${item.name} (${item.type || 'media'})`;
    if (state.selectedMediaId === item.id) li.classList.add('selected');
    li.onclick = () => {
      state.selectedMediaId = item.id;
      renderMedia();
    };
    els.mediaList.append(li);
  }
};

const renderTimeline = () => {
  els.timeline.innerHTML = '';
  const clips = state.project.timeline.tracks.video || [];
  clips.forEach((clip, index) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${index + 1}. ${clip.name}</strong><br/>start: ${clip.trimStart}s end: ${clip.trimEnd}s`;
    li.onclick = () => {
      els.preview.src = clip.src;
      els.preview.currentTime = clip.trimStart || 0;
      els.preview.play();
      setStatus(`Previewing clip: ${clip.name}`);
    };
    els.timeline.append(li);
  });
};

const refresh = () => {
  ensureProject();
  renderMedia();
  renderTimeline();
};

const emitTimelineUpdate = () => {
  socket.emit('timeline:update', {
    projectId: state.projectId,
    timeline: state.project.timeline
  });
};

els.loadProject.onclick = async () => {
  state.projectId = els.projectId.value.trim() || crypto.randomUUID();
  els.projectId.value = state.projectId;
  const res = await fetch(`/api/projects/${state.projectId}`);
  const data = await res.json();
  state.project = data.project;
  socket.emit('project:join', state.projectId);
  refresh();
  setStatus(`Loaded project ${state.projectId}`);
};

els.saveProject.onclick = async () => {
  if (!state.projectId) return setStatus('Load a project first');
  const res = await fetch(`/api/projects/${state.projectId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state.project)
  });
  if (res.ok) setStatus('Project saved');
};

els.uploadInput.onchange = async (event) => {
  const formData = new FormData();
  for (const file of event.target.files) {
    formData.append('files', file);
  }
  const res = await fetch('/api/upload', { method: 'POST', body: formData });
  const data = await res.json();
  if (!res.ok) return setStatus(data.error || 'Upload failed');
  state.project.media.push(...data.items);
  refresh();
  setStatus(`Uploaded ${data.items.length} media file(s)`);
};

els.importUrl.onclick = async () => {
  const url = els.mediaUrl.value.trim();
  if (!url) return;
  const res = await fetch('/api/import/url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  const data = await res.json();
  if (!res.ok) return setStatus(data.error || 'Import failed');
  state.project.media.push(data.item);
  refresh();
  setStatus('Media imported from URL');
};

els.searchPixabay.onclick = async () => {
  const q = els.pixabayQuery.value.trim();
  if (!q) return;
  const res = await fetch(`/api/pixabay/search?q=${encodeURIComponent(q)}&type=videos`);
  const data = await res.json();
  if (!res.ok) return setStatus(data.error || 'Search failed');

  const hits = data.data.hits || [];
  hits.slice(0, 5).forEach((hit) => {
    if (!hit.videos?.tiny?.url) return;
    state.project.media.push({
      id: crypto.randomUUID(),
      name: hit.tags,
      src: hit.videos.tiny.url,
      type: 'video/mp4',
      importedAt: new Date().toISOString()
    });
  });
  refresh();
  setStatus(`Added ${Math.min(hits.length, 5)} Pixabay results`);
};

els.addClip.onclick = () => {
  const media = state.project.media.find((item) => item.id === state.selectedMediaId);
  if (!media) return setStatus('Select media first');

  const clip = {
    id: crypto.randomUUID(),
    name: media.name,
    src: media.src,
    trimStart: Number(els.trimStart.value) || 0,
    trimEnd: Number(els.trimEnd.value) || 0
  };
  state.project.timeline.tracks.video.push(clip);
  renderTimeline();
  emitTimelineUpdate();
  setStatus('Clip added to timeline and synced live');
};

socket.on('timeline:updated', ({ projectId, timeline }) => {
  if (projectId !== state.projectId) return;
  state.project.timeline = timeline;
  renderTimeline();
  setStatus('Live timeline update received');
});

setStatus('Create/load a project to begin.');
