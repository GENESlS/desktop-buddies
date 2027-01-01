// Interactive desktop mini-games hosted inside compact floating cards

(function (global) {
  'use strict';

  class MiniGameManager {
    constructor(opts) {
      this.container = opts.container;
      this.sound = opts.sound;
      this.onReact = opts.onReact; // ({ anim, text, mood, burst })
      this.onBoopChallengeChange = opts.onBoopChallengeChange;
      this.onOpenChange = opts.onOpenChange;
      this.activeGame = null;
      this.cleanupFns = [];
    }

    isOpen() {
      return this.activeGame !== null;
    }

    close() {
      for (const fn of this.cleanupFns) {
        try { fn(); } catch (_) {}
      }
      this.cleanupFns = [];
      this.activeGame = null;
      this.container.innerHTML = '';
      this.container.classList.add('hidden');
      if (this.onBoopChallengeChange) this.onBoopChallengeChange(null);
      if (this.onOpenChange) this.onOpenChange(false);
    }

    renderShell(title, subtitle, bodyHtml) {
      this.container.innerHTML = `
        <div class="mg-card" data-interactive="true">
          <div class="mg-header">
            <div>
              <div class="mg-title">${title}</div>
              <div class="mg-sub">${subtitle}</div>
            </div>
            <button class="mg-close" title="Close" aria-label="Close">✕</button>
          </div>
          <div class="mg-body">${bodyHtml}</div>
        </div>
      `;
      this.container.classList.remove('hidden');
      this.container.querySelector('.mg-close').addEventListener('click', () => {
        this.sound.play('click');
        this.close();
      });
      if (this.onOpenChange) this.onOpenChange(true);
    }

    openLauncher() {
      this.close();
      this.activeGame = 'launcher';
      this.sound.play('pop');
      this.renderShell(
        'Mini-Games',
        'Pick a quick desktop break!',
        `
        <div class="mg-grid">
          <button class="mg-choice" data-game="stars"><span>⭐</span><b>Star Catch</b><small>15s reflex</small></button>
          <button class="mg-choice" data-game="rps"><span>✊</span><b>R-P-S</b><small>Best of 3</small></button>
          <button class="mg-choice" data-game="boop"><span>👆</span><b>Boop Rush</b><small>Tag the pet</small></button>
          <button class="mg-choice" data-game="trivia"><span>🔮</span><b>Trivia & Luck</b><small>Quiz or fortune</small></button>
        </div>
        `
      );
      this.container.querySelectorAll('.mg-choice').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.play('click');
          this.start(btn.dataset.game);
        });
      });
    }

    start(gameId) {
      switch (gameId) {
        case 'stars': this.startStarCatch(); break;
        case 'rps': this.startRPS(); break;
        case 'boop': this.startBoopRush(); break;
        case 'trivia': this.startTriviaOrFortune(); break;
        default: this.openLauncher();
      }
    }

    // 1. Star Catch
    startStarCatch() {
      this.close();
      this.activeGame = 'stars';
      this.sound.play('gameStart');
      let score = 0;
      let timeLeft = 15;
      let running = true;

      this.renderShell(
        '⭐ Star Catch',
        'Pop falling stars before they fade!',
        `
        <div class="mg-stats">
          <span>Score: <b id="sc-score">0</b></span>
          <span>Time: <b id="sc-time">15</b>s</span>
        </div>
        <div class="sc-arena" id="sc-arena"></div>
        <div class="mg-actions">
          <button class="mg-btn mg-secondary" id="sc-back">Menu</button>
          <button class="mg-btn" id="sc-restart">Restart</button>
        </div>
        `
      );

      const arena = this.container.querySelector('#sc-arena');
      const scoreEl = this.container.querySelector('#sc-score');
      const timeEl = this.container.querySelector('#sc-time');
      this.container.querySelector('#sc-back').addEventListener('click', () => this.openLauncher());
      this.container.querySelector('#sc-restart').addEventListener('click', () => this.startStarCatch());

      this.onReact({ anim: 'Dance', text: 'Grab the shiny stars! ⭐', mood: 'sparkle' });

      const spawnStar = () => {
        if (!running) return;
        const star = document.createElement('button');
        const isGold = Math.random() < 0.22;
        star.className = `sc-star ${isGold ? 'sc-gold' : ''}`;
        star.textContent = isGold ? '🌟' : '⭐';
        const leftPct = 8 + Math.random() * 82;
        star.style.left = `${leftPct}%`;
        star.style.top = '-24px';
        const dur = isGold ? 1900 : 2400 + Math.random() * 800;
        arena.appendChild(star);

        const startT = performance.now();
        let caught = false;

        star.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          if (caught || !running) return;
          caught = true;
          score += isGold ? 3 : 1;
          scoreEl.textContent = String(score);
          this.sound.play(isGold ? 'sparkle' : 'pop');
          star.classList.add('sc-popped');
          setTimeout(() => star.remove(), 180);
          if (score % 5 === 0) {
            this.onReact({ anim: 'Wave', text: `${score} points! Keep going!`, burst: 'star' });
          }
        });

        const fall = (now) => {
          if (caught || !running) {
            if (!caught) star.remove();
            return;
          }
          const p = (now - startT) / dur;
          if (p >= 1) {
            star.remove();
            return;
          }
          star.style.top = `${-24 + p * 188}px`;
          requestAnimationFrame(fall);
        };
        requestAnimationFrame(fall);
      };

      const spawnTimer = setInterval(spawnStar, 580);
      const clockTimer = setInterval(() => {
        timeLeft -= 1;
        timeEl.textContent = String(Math.max(0, timeLeft));
        if (timeLeft <= 0) {
          running = false;
          clearInterval(spawnTimer);
          clearInterval(clockTimer);
          this.sound.play(score >= 12 ? 'win' : 'tie');
          arena.innerHTML = `<div class="mg-finish">🎉 Time’s up!<br/><b>${score}</b> points!</div>`;
          this.onReact({
            anim: score >= 12 ? 'Dance' : 'Wave',
            text: score >= 12 ? `WHOA! ${score} stars! Superstar!` : `Fun round! ${score} stars caught!`,
            burst: 'confetti',
          });
        }
      }, 1000);

      spawnStar();
      this.cleanupFns.push(() => {
        running = false;
        clearInterval(spawnTimer);
        clearInterval(clockTimer);
      });
    }

    // 2. Rock-Paper-Scissors (Best of 3)
    startRPS() {
      this.close();
      this.activeGame = 'rps';
      this.sound.play('gameStart');
      let you = 0;
      let pet = 0;
      let locked = false;
      const icons = { rock: '✊', paper: '✋', scissors: '✌️' };
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

      this.renderShell(
        '✊ Rock-Paper-Scissors',
        'First to 2 wins!',
        `
        <div class="mg-stats">
          <span>You: <b id="rps-you">0</b></span>
          <span>Buddy: <b id="rps-pet">0</b></span>
        </div>
        <div class="rps-stage" id="rps-stage">Pick your move!</div>
        <div class="rps-btns">
          <button class="mg-choice" data-move="rock"><span>✊</span><b>Rock</b></button>
          <button class="mg-choice" data-move="paper"><span>✋</span><b>Paper</b></button>
          <button class="mg-choice" data-move="scissors"><span>✌️</span><b>Scissors</b></button>
        </div>
        <div class="mg-actions">
          <button class="mg-btn mg-secondary" id="rps-back">Menu</button>
          <button class="mg-btn" id="rps-reset">Reset</button>
        </div>
        `
      );

      const stage = this.container.querySelector('#rps-stage');
      const youEl = this.container.querySelector('#rps-you');
      const petEl = this.container.querySelector('#rps-pet');
      this.container.querySelector('#rps-back').addEventListener('click', () => this.openLauncher());
      this.container.querySelector('#rps-reset').addEventListener('click', () => this.startRPS());

      this.onReact({ anim: 'Wave', text: 'Ready… Rock, Paper, Scissors!' });

      this.container.querySelectorAll('[data-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (locked || you >= 2 || pet >= 2) return;
          locked = true;
          const myMove = btn.dataset.move;
          const moves = ['rock', 'paper', 'scissors'];
          const petMove = moves[Math.floor(Math.random() * 3)];
          this.sound.play('click');
          stage.innerHTML = `<span class="rps-bounce">${icons[myMove]} vs …</span>`;

          const t = setTimeout(() => {
            locked = false;
            if (myMove === petMove) {
              this.sound.play('tie');
              stage.innerHTML = `${icons[myMove]} vs ${icons[petMove]}<br/><b>Tie!</b>`;
              this.onReact({ anim: 'Talk', text: `Same pick! ${icons[petMove]}!` });
            } else if (beats[myMove] === petMove) {
              you += 1;
              youEl.textContent = String(you);
              this.sound.play(you >= 2 ? 'win' : 'pop');
              stage.innerHTML = `${icons[myMove]} vs ${icons[petMove]}<br/><b>You win round!</b>`;
              this.onReact({
                anim: you >= 2 ? 'Wave' : 'Talk',
                text: you >= 2 ? 'GG! You beat me fair and square! 🏆' : 'Ooh, nice throw!',
                burst: you >= 2 ? 'confetti' : 'star',
              });
            } else {
              pet += 1;
              petEl.textContent = String(pet);
              this.sound.play(pet >= 2 ? 'cheer' : 'giggle');
              stage.innerHTML = `${icons[myMove]} vs ${icons[petMove]}<br/><b>Buddy wins round!</b>`;
              this.onReact({
                anim: 'Dance',
                text: pet >= 2 ? 'Hehe, I won the match! Rematch? 🎉' : 'Aha! Gotcha!',
                burst: pet >= 2 ? 'star' : null,
              });
            }
          }, 420);
          this.cleanupFns.push(() => clearTimeout(t));
        });
      });
    }

    // 3. Boop Rush
    startBoopRush() {
      this.close();
      this.activeGame = 'boop';
      this.sound.play('gameStart');
      const goal = 8;
      let boops = 0;
      let startTime = performance.now();
      let done = false;

      this.renderShell(
        '👆 Boop Rush',
        `Boop your buddy ${goal} times as fast as you can!`,
        `
        <div class="mg-stats">
          <span>Boops: <b id="br-count">0 / ${goal}</b></span>
          <span>Time: <b id="br-time">0.0</b>s</span>
        </div>
        <div class="rps-stage" id="br-msg">Click directly on the avatar!</div>
        <div class="mg-actions">
          <button class="mg-btn mg-secondary" id="br-back">Menu</button>
          <button class="mg-btn" id="br-reset">Restart</button>
        </div>
        `
      );

      const countEl = this.container.querySelector('#br-count');
      const timeEl = this.container.querySelector('#br-time');
      const msgEl = this.container.querySelector('#br-msg');
      this.container.querySelector('#br-back').addEventListener('click', () => this.openLauncher());
      this.container.querySelector('#br-reset').addEventListener('click', () => this.startBoopRush());

      this.onReact({ anim: 'Wave', text: `Catch and boop me ${goal} times!`, burst: 'star' });

      const ticker = setInterval(() => {
        if (done) return;
        const sec = ((performance.now() - startTime) / 1000).toFixed(1);
        timeEl.textContent = sec;
      }, 100);

      const handler = () => {
        if (done) return;
        boops += 1;
        countEl.textContent = `${boops} / ${goal}`;
        if (boops >= goal) {
          done = true;
          clearInterval(ticker);
          const sec = ((performance.now() - startTime) / 1000).toFixed(2);
          timeEl.textContent = sec;
          msgEl.innerHTML = `🏆 Caught in <b>${sec}s</b>!`;
          this.sound.play('win');
          if (this.onBoopChallengeChange) this.onBoopChallengeChange(null);
          this.onReact({ anim: 'Dance', text: `${sec}s! Speedy booper!`, burst: 'confetti' });
          return true; // finished
        }
        msgEl.textContent = `${goal - boops} more to go!`;
        return false;
      };

      if (this.onBoopChallengeChange) this.onBoopChallengeChange(handler);
      this.cleanupFns.push(() => {
        done = true;
        clearInterval(ticker);
      });
    }

    // 4. Trivia & Fortune
    startTriviaOrFortune() {
      this.close();
      this.activeGame = 'trivia';
      this.sound.play('sparkle');
      const triviaList = global.PetDialogue.TRIVIA;
      const item = triviaList[Math.floor(Math.random() * triviaList.length)];

      this.renderShell(
        '🔮 Trivia & Fortune',
        'Answer a riddle or crack a fortune cookie!',
        `
        <div class="tr-question">${item.q}</div>
        <div class="tr-options">
          ${item.options.map((opt, i) => `<button class="mg-btn mg-secondary tr-opt" data-idx="${i}">${opt}</button>`).join('')}
        </div>
        <div class="tr-result" id="tr-result"></div>
        <div class="mg-actions">
          <button class="mg-btn mg-secondary" id="tr-back">Menu</button>
          <button class="mg-btn" id="tr-fortune">🥠 Fortune</button>
          <button class="mg-btn" id="tr-next">Next</button>
        </div>
        `
      );

      const resEl = this.container.querySelector('#tr-result');
      this.container.querySelector('#tr-back').addEventListener('click', () => this.openLauncher());
      this.container.querySelector('#tr-next').addEventListener('click', () => this.startTriviaOrFortune());
      this.container.querySelector('#tr-fortune').addEventListener('click', () => {
        this.sound.play('sparkle');
        this.onReact({ type: 'fortune', burst: 'heart' });
        resEl.innerHTML = '🥠 Check the chat bubble!';
      });

      let answered = false;
      this.container.querySelectorAll('.tr-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const idx = Number(btn.dataset.idx);
          const ok = idx === item.answer;
          btn.classList.add(ok ? 'tr-ok' : 'tr-bad');
          this.sound.play(ok ? 'win' : 'lose');
          resEl.textContent = ok ? item.win : item.lose;
          this.onReact({
            anim: ok ? 'Dance' : 'Talk',
            text: ok ? item.win : item.lose,
            burst: ok ? 'star' : null,
          });
        });
      });
    }
  }

  global.MiniGameManager = MiniGameManager;
})(window);
