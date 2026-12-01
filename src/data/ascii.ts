// Original ASCII figures used as exercise demonstrations. Each animation is a list
// of frames; every frame has the same number of lines so the box never jumps.
const f = (s: string) => s.replace(/^\n/, '').replace(/\n$/, '');

export const ANIMS: Record<string, string[]> = {
  agachar: [f(`
     O
    /|\\
     |
    / \\
   /   \\
═══════════`), f(`

     O
   _/|\\
   \\_|_
    | |
═══════════`)],
  avancar: [f(`
     O
    /|\\
     |
    / \\
   /   \\
═══════════`), f(`

     O
    /|\\
    _|_
   /   \\_
═══════════`)],
  ponte: [f(`


  O______
 /      /\\
═══════════`), f(`

     ___
  O_/   \\
 /       \\
═══════════`)],
  dobradica: [f(`
     O
    /|\\
     |
     |
    / \\
═══════════`), f(`

   O__
  /| \\
  ||  |
     / \\
═══════════`)],
  panturrilha: [f(`
     O
    /|\\
     |
    / \\
    | |
═══════════`), f(`
     O
    /|\\
     |
    / \\
    ' '
═══════════`)],
  flexao: [f(`


  O
   \\______
    |    \\
═══════════`), f(`



  O_______
  |      \\
═══════════`)],
  supino: [f(`
   ═╤═══╤═
    |   |
    |   |
  __O_____
  |  ‾‾‾ |
═══════════`), f(`

   ═╤═══╤═
    \\___/
  __O_____
  |  ‾‾‾ |
═══════════`)],
  desenvolvimento: [f(`
   ▪     ▪
   |  O  |
    \\/|\\/
      |
     / \\
═══════════`), f(`
   ▪  O  ▪
    \\ | /
     \\|/
      |
     / \\
═══════════`)],
  mergulho: [f(`

    O
   /|___
  | |   \\
 _|_|    |
═══════════`), f(`


    O
  _/|___
 |  |   \\_
═══════════`)],
  rosca: [f(`
     O
    /|\\
   ▪ | ▪
    / \\
   /   \\
═══════════`), f(`
     O
  ▪_/|\\_▪
     |
    / \\
   /   \\
═══════════`)],
  remada: [f(`

   O
    \\___
    |\\  \\
    ▪ \\  \\
═══════════`), f(`

   O ▪
    \\_|_
     \\  \\
      \\  \\
═══════════`)],
  puxada: [f(`
  ═══════════
   \\     /
    \\ O /
     \\|/
     / \\
═══════════`), f(`
  ═══════════
    \\ O /
     \\|/
      |
     / \\
═══════════`)],
  prancha: [f(`



  O________
  |_       \\
═══════════`), f(`



  o________
  |_       \\
═══════════`)],
  deadbug: [f(`

    |  |
    O__|
     ‾‾|_
       ‾
═══════════`), f(`

    \\
    O___
     ‾‾ \\___
       ‾
═══════════`)],
  perdigueiro: [f(`



  O______
  |      |
═══════════`), f(`


 _
  \\O______
         |\\___
═══════════`)],
  abdominal: [f(`



  O___/\\
       \\
═══════════`), f(`


   O
    \\_/\\
       \\
═══════════`)],
  polichinelo: [f(`
     O
    /|\\
     |
     |
    / \\
═══════════`), f(`
  \\  O  /
   \\_|_/
     |
    / \\
   /   \\
═══════════`)],
  corrida: [f(`
     O
    /|\\
     |\\
    /  ‾
    |
═══════════`), f(`
     O
    /|\\
    /|
   ‾  \\
      |
═══════════`)],
  escalador: [f(`



  O______
  | \\    \\
═══════════`), f(`



  O__ ___
  |  ‾/  \\
═══════════`)],
  burpee: [f(`
     O
    /|\\
     |
    / \\
   /   \\
═══════════`), f(`


    _O
   / |\\
   |_|_\\
═══════════`), f(`



  O_______
  |      \\
═══════════`), f(`
  \\  O  /
   \\_|_/
     |
    / \\

═══════════`)],
  corda: [f(`

     O
   _/|\\_~~~
     |  ~
    / \\
═══════════`), f(`

     O
   ‾\\|/‾~~~
     |    ~
    / \\
═══════════`)],
  gato: [f(`


   ____
  O    \\
  |     |
═══════════`), f(`



  O\\____/
  |     |
═══════════`)],
  mobilidade: [f(`


    O
   /|\\
  /_|_\\_
═══════════`), f(`


    O
   /|\\
  _/|_\\
═══════════`)]
};

export const animFor = (key: string) => ANIMS[key] ?? ANIMS.agachar;

/** Horizontal ASCII bar: value in 0..1, width characters. */
export function asciiBar(ratio: number, width = 12): string {
  const r = Math.max(0, Math.min(1, ratio));
  const full = Math.round(r * width);
  return '█'.repeat(full) + '░'.repeat(width - full);
}

/** Vertical sparkline from values using block characters. */
export function sparkline(values: number[]): string {
  const blocks = '▁▂▃▄▅▆▇█';
  const max = Math.max(...values, 0);
  if (max <= 0) return values.map(() => '▁').join('');
  return values.map((v) => blocks[Math.min(7, Math.round((v / max) * 7))]).join('');
}
