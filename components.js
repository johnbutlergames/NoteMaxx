class Oscillator {
    constructor(frequency) {
        this.started = false;
        this._context = new AudioContext();
        this.oscillator = this._context.createOscillator();
        this.oscillator.connect(this._context.destination);

        if (frequency) this.frequency = frequency;
    }
    set frequency(frequency) {
        this._frequency = frequency;
        this.oscillator.frequency.setValueAtTime(frequency, this._context.currentTime);
    }
    play() {
        if(!this.started) {
            this.started = true;
            this.oscillator.start();
        }
        this._context.resume();
    }
    pause() {
        this._context.suspend();
    }
    set context(context) {
        this._context = context;
        this.oscillator = this._context.createOscillator();
        this.oscillator.frequency.setValueAtTime(this._frequency, this._context.currentTime);
        this.oscillator.connect(this._context.destination);
    }
}

class Note {
    constructor(name = Note.defaultNote + Note.defaultOctave) {
        this._name = name;
        this._index = Note.noteNameToIndex(name);
        this.oscillator = new Oscillator(this.frequency);
        this._context = new AudioContext();
        this.oscillator.context = this._context;
    }
    transpose(steps) {
        this._index += steps;
        this._name = Note.noteIndexToName(this.index);
        this.oscillator.frequency = this.frequency;
    }
    fromIndex(index) {
        this.index = index;
        this._name = Note.noteIndexToName(this.index);
        this.oscillator.frequency = this.frequency;
        return this;
    }
    set context(context) {
        this._context = context;
        this.oscillator.context = this._context;
    }
    get index() {
        return this._index;
    }
    set index(index) {
        this._index = index;
        this._name = Note.noteIndexToName(index);
        this.oscillator.frequency = this.frequency;
    }
    get name() {
        return this._name;
    }
    set name(name) {
        this._name = name;
        this.index = Note.noteNameToIndex(name);
        this.oscillator.frequency = this.frequency;
    }
    get frequency() {
        return 2 ** ((this.index - 4 * 12) / 12) * 440;
    }
    play() {
        this.oscillator.play();
    }
    pause() {
        this.oscillator.pause();
    }
    static defaultOctave = 4
    static defaultNote = "C"
    static noteValues = [
        { index: 0, names: ["C"] },
        { index: 1, names: ["C#", "D♭", "Db"] },
        { index: 2, names: ["D"] },
        { index: 3, names: ["E♭", "Eb", "D#"] },
        { index: 4, names: ["E", "F♭", "Fb"] },
        { index: 5, names: ["F"] },
        { index: 6, names: ["F#", "G♭", "Gb"] },
        { index: 7, names: ["G"] },
        { index: 8, names: ["A♭", "Ab", "G#"] },
        { index: 9, names: ["A"] },
        { index: 10, names: ["B♭", "Bb", "A#"] },
        { index: 11, names: ["B", "C♭", "Cb"] },
    ]
    static parseNoteName(name) {
        return {
            octave: Number((name.match(/[\d\-]+/) || [Note.defaultOctave])[0]),
            note: (name.match(/[^\d\-]+/) || [Note.defaultNote])[0]
        }
    }
    static noteNameToIndex(name) {
        let data = Note.parseNoteName(name);
        return data.octave * 12 + Note.noteValues.find(e => e.names.includes(data.note)).index;
    }
    static noteIndexToName(index) {
        let octave = Math.floor(index / 12);
        let noteIndex = index - octave * 12;
        let possibleNoteNames = Note.noteValues.find(e => e.index === noteIndex).names;
        return possibleNoteNames[0] + octave;
    }
}

class Chord {
    constructor(chord = Chord.defaultNote + Chord.defaultIndentifier) {
        this._chord = chord;
        this.playing = false;
        this.setDataFromChordName(chord);
    }
    setDataFromChordName(name) {
        let data = Chord.parseChordName(name);
        this._root = new Note(data.root);
        this._identifier = data.identifier;

        let chordData = Chord.chords.find(e => e.identifier == this._identifier);
        console.log(data);
        this._chordName = chordData.name;

        this.setNotesFromChordData(chordData);
    }
    setNotesFromChordData(chordData) {
        this.noteIndexes = chordData.notes;
        this.notes = chordData.notes.map(e => {
            return new Note().fromIndex(this.root.index + e);
        });
        if (this.playing) this.play();
    }
    transpose(steps) {
        this._root.transpose(steps);
        this.notes.forEach(e => e.transpose(steps));
    }
    playForDuration(ms) {
        this.play();
        setTimeout(() => {
            this.pause();
        }, ms);
    }
    play() {
        this.notes.forEach(e => e.play());
        this.playing = true;
    }
    pause() {
        this.notes.forEach(e => e.pause());
        this.playing = false;
    }
    get root() {
        return this._root;
    }
    set root(root) {
        this._root = root;
        let chordData = Chord.chords.find(e => e.identifier == this._identifier);
        this.notes = chordData.notes.map(e => {
            return new Note().fromIndex(this.root.index + e);
        });
        if (this.playing) this.play();
    }
    get chord() {
        return this._chord;
    }
    set chord(chord) {
        this._chord = chord;
        this.setDataFromChordName(chord);
    }
    get chordName() {
        return this._chordName;
    }
    set chordName(chordName) {
        this._chordName = chordName;

        let chordData = Chord.chords.find(e => e.name == this._chordName);
        this._identifier = chordData.identifier;

        this.setNotesFromChordData(chordData);
    }
    get identifier() {
        return this._identifier;
    }
    set identifier(identifier) {
        this._identifier = identifier;

        let chordData = Chord.chords.find(e => e.identifier == this._identifier);
        this._chordName = chordData.name;

        this.setNotesFromChordData(chordData);
    }
    static defaultNote = "C"
    static defaultIndentifier = ""
    static chords = [
        { name: "major", identifier: "", notes: [0, 4, 7] },
        { name: "minor", identifier: "m", notes: [0, 3, 7] },
        { name: "major sixth", identifier: "6", notes: [0, 4, 7, 9] },
        { name: "minor sixth", identifier: "m6", notes: [0, 3, 7, 9] },
        { name: "major seventh", identifier: "maj7", notes: [0, 4, 7, 11] },
        { name: "dominant seventh", identifier: "7", notes: [0, 4, 7, 10] },
        { name: "minor seventh", identifier: "m7", notes: [0, 3, 7, 10] },
        { name: "minor major seventh", identifier: "m(maj7)", notes: [0, 3, 7, 11] },
        { name: "dominant ninth", identifier: "9", notes: [0, 4, 7, 10, 14] },
        { name: "minor ninth", identifier: "m9", notes: [0, 3, 7, 10, 14] },
        { name: "major ninth", identifier: "maj9", notes: [0, 4, 7, 11, 14] },
        { name: "dominant eleventh", identifier: "11", notes: [0, 4, 7, 10, 14, 17] },
        { name: "minor eleventh", identifier: "m11", notes: [0, 3, 7, 10, 14, 17] },
        { name: "dominant thirteenth", identifier: "13", notes: [0, 4, 7, 10, 14, 21] },
        { name: "minor thirteenth", identifier: "m13", notes: [0, 3, 7, 10, 14, 21] },
        { name: "suspended second", identifier: "sus2", notes: [0, 2, 7] },
        { name: "suspended fourth", identifier: "sus4", notes: [0, 5, 7] },
        { name: "dominant seventh suspended fourth", identifier: "7sus4", notes: [0, 5, 7, 10] },
        { name: "diminished triad", identifier: "°", notes: [0, 3, 6] },
        { name: "fully diminished seventh", identifier: "°7", notes: [0, 3, 6, 9] },
        { name: "half diminished", identifier: "m7♭5", notes: [0, 3, 6, 10] },
        { name: "augmented triad", identifier: "+", notes: [0, 4, 8] },
        { name: "augmented seventh", identifier: "+7", notes: [0, 4, 8, 10] },
        { name: "major seventh sharp five", identifier: "maj7#5", notes: [0, 4, 8, 11] },
        { name: "dominant seventh sharp five", identifier: "7#5", notes: [0, 4, 8, 10] },
        { name: "dominant seventh flat five", identifier: "7♭5", notes: [0, 4, 6, 11] },
        { name: "dominant ninth flat five", identifier: "9♭5", notes: [0, 4, 6, 10, 14] },
        { name: "dominant ninth sharp five", identifier: "9#5", notes: [0, 4, 8, 10, 14] },
        { name: "dominant seventh sharp nine", identifier: "7#9", notes: [0, 4, 7, 10, 15] },
        { name: "dominant seventh flat nine", identifier: "7♭9", notes: [0, 4, 7, 10, 13] },
    ]
    static parseChordName(name) {
        return {
            root: (name.match(/[ABCDEFGb♭#]+/) || [Chord.defaultNote])[0],
            identifier: (name.match(/[^ABCDEFGb♭#][^ABCDEFG]*/) || [Chord.defaultIndentifier])[0]
        }
    }
}

class ChordProgression {
    constructor() {
        
    }
}