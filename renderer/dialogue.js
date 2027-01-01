// Personality-rich dialogue lines for Sprout & Wisp

(function (global) {
  'use strict';

  const DIALOGUE = {
    sprout: {
      name: 'Sprout',
      tagline: 'Sunny Potted Buddy',
      animations: ['Idle', 'Wave', 'Dance', 'March', 'Talk'],
      specialAnim: 'March',
      greetings: [
        'Hiii! Ready for a sunny desktop day? 🌱',
        'Sprout reporting for desktop duty! Right-click me anytime!',
        'Oooh, fresh air on your screen today!',
      ],
      poke: [
        'Boop! Hey, careful with the leaves! 😆',
        'Hehe, that tickles my flowerpot!',
        'Poke poke! Need a little break?',
        'Whoa! Don’t spill my soil!',
      ],
      pokeCombo: [
        'HEY! Five boops in a row?! That’s a leaf-shaking record!',
        'Okay okay, you win the poking contest! Wanna play a REAL game?',
        'Dizzy sprout!! *wobble wobble*',
      ],
      mouseClose: [
        'Oh! Cursor nearby! Are we waving?',
        'Pssst… scratch behind my leaves?',
        'Hi little arrow friend!',
        'Watcha pointing at?',
      ],
      pickup: [
        'Wheee! Flying flowerpot!',
        'Up we go! Where are we moving?',
        'Don’t drop me on the recycle bin!',
      ],
      drop: [
        'Thump! Nice landing spot!',
        'Ooh, I like the view from here!',
        'Safe and potted! ✨',
      ],
      bounce: [
        'BOING! Whoa, that was a bumpy throw!',
        'My roots are scrambled! Do it again—wait no, gently!',
      ],
      switchIn: [
        'Sprout is here! Let’s grow some fun! 🌿',
        'Ta-da! Potted and ready to march!',
      ],
      idle: [
        'Wonder if your desktop has enough sunlight…',
        'Did you drink water recently? I love water! 💧',
        'I can march right along your taskbar!',
        'Feeling like a quick mini-game? Right-click me!',
        'Those desktop icons look like tiny stepping stones.',
        'Just vibing in my pot. 🎵',
      ],
      gameInvite: [
        'Hey! Wanna play a quick desktop game?',
        'Break time? I dare you to beat me at Rock-Paper-Scissors!',
        'I spotted falling stars earlier—wanna try Star Catch?',
      ],
      windowOpen: {
        browser: [
          'Opening the browser! Looking up plant care tips? 🌐',
          'Surfing the web! Don’t forget to come back and boop me!',
        ],
        code: [
          'Ooh, coding time! Squash those bugs like garden pests! 💻',
          'Building something cool? I’ll cheer from the corner!',
        ],
        chat: [
          'Chat app opened! Tell your friends Sprout says hi! 💬',
          'Ooh, got a message? Don’t leave them on read!',
        ],
        media: [
          'Music time! Let me dance to the beat! 🎶',
          'Turn it up! *bounces leaves*',
        ],
        game: [
          'Game launcher! Can I be player two? 🎮',
          'Have fun! I’ll guard your desktop while you play!',
        ],
        explorer: [
          'File explorer! Tidying up the desktop garden? 📁',
          'Ooh, treasure hunting in folders!',
        ],
        notes: [
          'Writing notes! Need a doodle break? 📝',
          'I’ll watch your cursor while you write!',
        ],
        terminal: [
          'Oooh, hacker mode! Type something fancy! ⌨️',
          'Beep boop! Console open!',
        ],
        calc: [
          'Calculator! Counting how many leaves I have? 🧮',
          'Math time! Two plus two is… a flower!',
        ],
        generic: [
          'Ooh, you opened “{title}”! Looks interesting!',
          'New window spotted: {title}! 👀',
          'Mind if I sit on top of “{title}”?',
        ],
      },
      fortunes: [
        'You will find something awesome you weren’t even looking for today. 🌱',
        'A tiny break right now will make your next hour twice as bright.',
        'Your next creative idea is about to sprout!',
        'Good vibes are growing right beneath your keyboard.',
        'Expect a happy surprise before the sun goes down. ☀️',
      ],
    },
    wisp: {
      name: 'Wisp',
      tagline: 'Cozy Nightcap Spirit',
      animations: ['Idle', 'Wave', 'Dance', 'Cheer', 'Talk'],
      specialAnim: 'Cheer',
      greetings: [
        'Boo! Just kidding—hello from the ethereal plane! ✨',
        'Wisp has drifted onto your desktop! Cozy nightcap ready.',
        'Hiya! Float-by check: everything comfy?',
      ],
      poke: [
        'Eep! My hand went right through… wait no, that tickled!',
        'Boop! Careful, you’ll muss my nightcap! 🌙',
        'Ooh, chilly boop!',
        'Hehe, ghostly giggle!',
      ],
      pokeCombo: [
        'Whoa! That’s a spectral boop storm!',
        'Stop poking my ectoplasm! Wait—actually it’s kinda funny!',
        'Alright, alright! Let’s settle this with a mini-game!',
      ],
      mouseClose: [
        'Ooh, shiny cursor! Like a tiny comet!',
        'Floaty arrow spotted…',
        'Pssst, wanna hear a ghost joke?',
        'Right there! Hovering near my cap!',
      ],
      pickup: [
        'Woooaaah! Even floatier than usual!',
        'Airborne spirit! To the top corner!',
        'Wheee, don’t drop my nightcap!',
      ],
      drop: [
        'Drift… drift… landed! Soft as a cloud.',
        'Cozy spot! I’ll haunt this pixel gently.',
        'Ta-da! Floating right here. ✨',
      ],
      bounce: [
        'Whoosh! That nearly spun my hat right off!',
        '10/10 tumble! My tail is dizzy!',
      ],
      switchIn: [
        'Wisp drifting in! Did someone summon a buddy? 🌙',
        'Poof! One cozy spirit, ready to float!',
      ],
      idle: [
        'Your wallpaper is really cozy from up here…',
        'Yawn… my nightcap is strictly for fashion. Mostly.',
        'Boo! …Did I get you? No? I’ll practice.',
        'Right-click me for mini-games and spooky good vibes!',
        'Floating saves so much energy on leg day.',
        'Stars look extra sparkly tonight. ✨',
      ],
      gameInvite: [
        'Up for a quick game? I promise not to float the pieces!',
        'Star Catch! Let’s see how many sparkles we can grab!',
        'Best of 3 Rock-Paper-Scissors? Boo-tiful!',
      ],
      windowOpen: {
        browser: [
          'Ooh, the internet portal! Where are we drifting? 🌐',
          'Browser open! Careful not to fall down a rabbit hole!',
        ],
        code: [
          'Late-night coding vibes! I’ll chase away phantom bugs! 👻',
          'Writing magic spells in code?',
        ],
        chat: [
          'Whispering to friends! Send a spooky wave for me! 💬',
          'Ooh, social hour!',
        ],
        media: [
          'Oooh, tunes! Watch my nightcap groove! 🎶',
          'Now that’s a spectral jam!',
        ],
        game: [
          'Ooh, game time! Need a glowing cheerleader? 🎮',
          'Good luck, have fun! *ghostly pom-poms*',
        ],
        explorer: [
          'Digging through ancient scrolls… er, folders! 📁',
          'Find anything haunted in there?',
        ],
        notes: [
          'Writing stories? Make sure there’s a friendly ghost! 📝',
          'Take your time—I’ll just hover quietly.',
        ],
        terminal: [
          'Dark terminal… my aesthetic! 🖤',
          'Casting command-line incantations!',
        ],
        calc: [
          'Numbers! Boo-lean logic time! 🧮',
          'I can count up to… infinity!',
        ],
        generic: [
          'Ooh, “{title}” just materialized!',
          'A wild window appeared: {title}! ✨',
          'Ooh, cozy new frame: “{title}”!',
        ],
      },
      fortunes: [
        'A cozy moment and a lucky break are floating straight toward you. 🌙',
        'Trust your intuition today—it’s glowing bright!',
        'Something you thought was tricky will suddenly click into place.',
        'Good energy surrounds your screen tonight. ✨',
        'You will smile at a tiny detail later today.',
      ],
    },
  };

  const TRIVIA = [
    {
      q: 'Which classic 2000s desktop buddy loved to climb window edges and multiply?',
      options: ['Shimeji', 'Winamp', 'Paint'],
      answer: 0,
      win: 'Ding ding! Classic Shimeji chaos!',
      lose: 'Close! It was Shimeji—the mischievous desktop climbers!',
    },
    {
      q: 'Which shortcut quickly minimizes all windows to peek at the real desktop?',
      options: ['Win + D', 'Ctrl + S', 'Alt + F4'],
      answer: 0,
      win: 'Nice! Win + D reveals the desktop right away!',
      lose: 'That’d be Win + D! (Definitely not Alt + F4!)',
    },
    {
      q: 'What do plants like Sprout turn sunlight into?',
      options: ['Energy (glucose)', 'Wi-Fi', 'Pixel dust'],
      answer: 0,
      win: 'Correct! Photosynthesis power! 🌱',
      lose: 'Haha, sadly not Wi-Fi—it’s energy via photosynthesis!',
    },
    {
      q: 'What color is Wisp’s cozy nightcap?',
      options: ['Lavender purple', 'Bright orange', 'Forest green'],
      answer: 0,
      win: 'You noticed! Lavender magic! 💜',
      lose: 'Peek up at Wisp—it’s lavender purple!',
    },
    {
      q: 'In Rock-Paper-Scissors, what beats Scissors?',
      options: ['Rock', 'Paper', 'A sneeze'],
      answer: 0,
      win: 'Rock crushes scissors! Ready for a match?',
      lose: 'Rock wins that matchup!',
    },
  ];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function classifyWindowTitle(title) {
    const t = (title || '').toLowerCase();
    if (/chrome|firefox|edge|brave|opera|vivaldi|browser|safari/.test(t)) return 'browser';
    if (/visual studio|vs code|vscode|cursor|sublime|intellij|pycharm|rider|webstorm|notepad\+\+/.test(t)) return 'code';
    if (/discord|slack|teams|whatsapp|telegram|signal|zoom/.test(t)) return 'chat';
    if (/spotify|vlc|music|media player|youtube music|foobar|winamp/.test(t)) return 'media';
    if (/steam|epic games|minecraft|roblox|valorant|league|genshin|unity|godot|unreal/.test(t)) return 'game';
    if (/file explorer|explorer|finder|downloads|documents/.test(t)) return 'explorer';
    if (/notepad|word|docs|obsidian|notion|writer/.test(t)) return 'notes';
    if (/powershell|command prompt|cmd|terminal|bash|wsl|konsole/.test(t)) return 'terminal';
    if (/calculator|calc/.test(t)) return 'calc';
    return 'generic';
  }

  function getWindowReaction(avatarKey, rawTitle) {
    const profile = DIALOGUE[avatarKey] || DIALOGUE.sprout;
    const cat = classifyWindowTitle(rawTitle);
    const shortTitle = (rawTitle || 'new window').replace(/\s+[-—|].*$/, '').trim().slice(0, 28) || 'new window';
    const line = pick(profile.windowOpen[cat] || profile.windowOpen.generic);
    return line.replace('{title}', shortTitle);
  }

  global.PetDialogue = {
    DIALOGUE,
    TRIVIA,
    pick,
    classifyWindowTitle,
    getWindowReaction,
  };
})(window);
