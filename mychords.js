import { chordTypes, pitchClass } from './chords.js';

const chordExtensions = new Set(Object.values(chordTypes).flat().map(({ extension }) => extension));

export function chordId(chord) {
	return `${pitchClass(chord.root)}:${chord.type}`;
}

export function parseChordId(id) {
	if (typeof id !== 'string') return null;

	const separator = id.indexOf(':');
	if (separator < 1) return null;

	const rootPitchClass = Number(id.slice(0, separator));
	const type = id.slice(separator + 1);
	if (!Number.isInteger(rootPitchClass) || rootPitchClass < 0 || rootPitchClass > 11 ||
		!chordExtensions.has(type)) {
		return null;
	}

	return { rootPitchClass, type };
}

export function normalizeMychordsIds(ids) {
	if (!Array.isArray(ids)) return [];

	const normalized = [];
	for (const id of ids) {
		const parsedId = parseChordId(id);
		if (!parsedId) continue;

		const normalizedId = `${parsedId.rootPitchClass}:${parsedId.type}`;
		if (!normalized.includes(normalizedId)) normalized.push(normalizedId);
	}
	return normalized;
}

export function addChordToMychords(ids, chord) {
	const id = chordId(chord);
	return ids.includes(id) ? ids : [...ids, id];
}

export function removeChordFromMychords(ids, id) {
	return ids.filter(mychordsId => mychordsId !== id);
}

export function moveChordInMychords(ids, draggedId, targetId, afterTarget) {
	if (draggedId === targetId) return ids;

	const sourceIndex = ids.indexOf(draggedId);
	const targetIndex = ids.indexOf(targetId);
	if (sourceIndex === -1 || targetIndex === -1) return ids;

	const reordered = [...ids];
	reordered.splice(sourceIndex, 1);
	// Without an explicit side, move into the target's original position.
	const adjustedTargetIndex = reordered.indexOf(targetId) + Number(afterTarget ?? (sourceIndex < targetIndex));
	reordered.splice(adjustedTargetIndex, 0, draggedId);
	return reordered;
}
