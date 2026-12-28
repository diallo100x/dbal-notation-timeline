const PPQ = 480;
const example = { title: "Neon Window — demo", ppq: PPQ, tempoMap: [{ tick: 0, bpm: 96, timeSignature: [4, 4] }], notes: [
  { id: "n1", stemId: "vocal", instrument: "voice", voiceId: "lead", midi: 72, velocity: 108, startTick: 0, durationTicks: 480 },
  { id: "n2", stemId: "vocal", instrument: "voice", voiceId: "lead", midi: 74, velocity: 103, startTick: 480, durationTicks: 480 },
  { id: "n3", stemId: "vocal", instrument: "voice", voiceId: "lead", midi: 76, velocity: 110, startTick: 960, durationTicks: 960 },
  { id: "n4", stemId: "keys", instrument: "piano", voiceId: "harmony-1", midi: 67, velocity: 80, startTick: 0, durationTicks: 960 },
  { id: "n5", stemId: "keys", instrument: "piano", voiceId: "harmony-1", midi: 71, velocity: 77, startTick: 960, durationTicks: 960 },
  { id: "n6", stemId: "bass", instrument: "bass", voiceId: "bass", midi: 48, velocity: 94, startTick: 0, durationTicks: 1920 }
], chords: [
  { id: "c1", startTick: 0, durationTicks: 960, symbol: "Cmaj7", pitchClasses: ["C", "E", "G", "B"] },
  { id: "c2", startTick: 960, durationTicks: 960, symbol: "Am7", pitchClasses: ["A", "C", "E", "G"], lockedByUser: true }
], lyrics: [{ id: "l1", text: "Ne-on", startTick: 0, durationTicks: 960, noteId: "n1" }, { id: "l2", text: "win-dow", startTick: 960, durationTicks: 960, noteId: "n3" }] };

let project = structuredClone(example), selectedId = null, playing = false, playTimer = null, cursorTick = 0;
const $ = id => document.getElementById(id);
const ticksToX = tick => tick / PPQ * 120;
const midiName = midi => ["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"][midi % 12] + (Math.floor(midi / 12) - 1);
const noteColor = n => n.voiceId === "bass" ? "var(--gold)" : n.voiceId === "lead" ? "var(--cyan)" : "var(--accent)";

function render() {
  $("projectTitle").textContent = project.title || "Untitled transcription";
  $("ppqLabel").textContent = project.ppq;
  $("noteCount").textContent = `${project.notes.length} notes`;
  $("tempoInput").value = project.tempoMap[0]?.bpm || 96;
  renderScore(); renderRoll(); renderLyrics(); renderInspector();
}
function renderScore() {
  const el = $("score"); el.innerHTML = '<div class="staff"></div><div class="clef">𝄞</div>';
  for (let m = 0; m <= 2; m++) { const line = document.createElement("div"); line.className = "measure-line"; line.style.left = `${m * 240}px`; el.appendChild(line); }
  project.chords.forEach(c => { const node = document.createElement("div"); node.className = "score-chord"; node.style.left = `${ticksToX(c.startTick) + 58}px`; node.textContent = c.symbol; el.appendChild(node); });
  project.notes.filter(n => n.voiceId === "lead").forEach(n => { const node = document.createElement("div"); node.className = "score-note"; node.style.left = `${ticksToX(n.startTick) + 64}px`; node.style.top = `${102 - (n.midi - 60) * 3}px`; el.appendChild(node); });
}
function renderRoll() {
  const labels = $("rollLabels"), canvas = $("rollCanvas"); labels.innerHTML = ""; canvas.innerHTML = "";
  for (let midi = 84; midi >= 48; midi--) { const l = document.createElement("div"); l.className = "pitch-label"; l.textContent = midiName(midi); labels.appendChild(l); }
  project.notes.forEach(n => { const el = document.createElement("div"); el.className = `note${selectedId === n.id ? " selected" : ""}`; el.dataset.id = n.id; el.style.left = `${ticksToX(n.startTick)}px`; el.style.top = `${(84 - n.midi) * 22}px`; el.style.width = `${Math.max(28, ticksToX(n.durationTicks) - 3)}px`; el.style.background = noteColor(n); el.textContent = midiName(n.midi); el.onclick = () => { selectedId = n.id; render(); }; canvas.appendChild(el); });
}
function renderLyrics() { const el = $("lyrics"); el.innerHTML = ""; project.lyrics.forEach(l => { const node = document.createElement("span"); node.className = "lyric"; node.style.left = `${ticksToX(l.startTick)}px`; node.textContent = l.text; el.appendChild(node); }); }
function renderInspector() {
  const content = $("inspectorContent"), n = project.notes.find(x => x.id === selectedId); $("selectionLabel").textContent = n ? n.id : "Nothing selected";
  if (!n) { content.innerHTML = '<p class="muted">Select a MIDI note to edit it.</p>'; return; }
  content.innerHTML = `<div class="field"><label>Pitch</label><input id="editMidi" type="number" min="0" max="127" value="${n.midi}"></div><div class="field"><label>Start tick</label><input id="editStart" type="number" min="0" step="120" value="${n.startTick}"></div><div class="field"><label>Duration ticks</label><input id="editDuration" type="number" min="1" step="120" value="${n.durationTicks}"></div><div class="field"><label>Voice</label><select id="editVoice"><option value="lead">lead</option><option value="harmony-1">harmony-1</option><option value="bass">bass</option></select></div><div class="inspector-actions"><button id="saveNote" class="primary">Apply</button><button id="deleteNote" class="danger">Delete</button></div>`;
  $("editVoice").value = n.voiceId;
  $("saveNote").onclick = () => { n.midi = Number($("editMidi").value); n.startTick = Number($("editStart").value); n.durationTicks = Number($("editDuration").value); n.voiceId = $("editVoice").value; status("Updated note and recomputed symbolic views"); render(); };
  $("deleteNote").onclick = () => { project.notes = project.notes.filter(x => x.id !== n.id); selectedId = null; status("Deleted note"); render(); };
}
function status(message) { $("statusMessage").textContent = message; }
function setTempo() { project.tempoMap[0].bpm = Number($("tempoInput").value); status(`Tempo set to ${project.tempoMap[0].bpm} BPM`); }
function exportProject() { const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "notation-project.json"; a.click(); URL.revokeObjectURL(a.href); status("Project exported"); }
function play() { playing = !playing; $("playButton").textContent = playing ? "■ Stop" : "▶ Play"; if (!playing) { clearInterval(playTimer); return; } cursorTick = 0; playTimer = setInterval(() => { cursorTick += PPQ / 10; const seconds = cursorTick / PPQ * 60 / project.tempoMap[0].bpm; $("positionLabel").textContent = `${Math.floor(cursorTick / PPQ / 4) + 1}.${Math.floor(cursorTick / PPQ) % 4 + 1}.${String(Math.floor(cursorTick % PPQ)).padStart(3,"0")}`; if (seconds > 8) { playing = false; clearInterval(playTimer); $("playButton").textContent = "▶ Play"; } }, 100); }
$("tempoInput").onchange = setTempo; $("playButton").onclick = play; $("exportButton").onclick = exportProject; $("resetButton").onclick = () => { project = structuredClone(example); selectedId = null; status("Restored example project"); render(); }; $("importInput").onchange = e => { const file = e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const incoming = JSON.parse(reader.result); if (!incoming.notes || !incoming.chords || !incoming.lyrics) throw new Error("Invalid project"); project = incoming; selectedId = null; status("Imported project"); render(); } catch { status("Import failed: expected a transcription project JSON"); } }; reader.readAsText(file); };
render();
