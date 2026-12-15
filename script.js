
const $ = id => document.querySelector(id);
const game = $('#game');
const area = $('#area');
const start = $('#start');
const pause = $('#pause');
const message = $('#message');
const colors = document.querySelectorAll('.color');

let state = 0;
let timer, ballTimer, startTime, gameTime;
let best = Infinity;
let score = 0, life = 3;
let totalTime = 0;
let color = colors[0].style.backgroundColor;
let pausedAt = null;

function resetBall() {
    score = 0;
    life = 3;
    totalTime = 0;
    $('#score').textContent = score;
    $('#life').innerHTML = '<i></i>'.repeat(life);
}

function stop() {
    clearTimeout(timer);
    clearInterval(ballTimer);
    $('#ballGame').querySelectorAll('.ball, .confetti').forEach(b => b.remove());
    area.classList.remove('paused');
    pausedAt = null;
    start.disabled = false;
    pause.disabled = true;
    pause.textContent = '一時停止';
}

function mode(n) {
    stop();
    resetBall();
    state = 0;
    game.textContent = 'スタート';
    game.style.background = '#29384b';
    message.textContent = '';
    $('#reaction').hidden = n !== 1;
    $('#ballGame').hidden = n !== 2;
}

$('#mode1').onclick = () => mode(1);
$('#mode2').onclick = () => mode(2);

game.onclick = () => {
    if (state === 0) {
        state = 1;
        game.textContent = '待ってください';
        game.style.background = '#b94350';

        timer = setTimeout(() => {
            state = 2;
            game.textContent = 'クリック';
            game.style.background = '#278653';
            startTime = performance.now();
        }, 2000 + Math.random() * 3000);

    } else if (state === 1) {
        clearTimeout(timer);
        game.textContent = 'タイミングミス';
        game.style.background = '#a07824';
        state = 0;

    } else {
        const result = Math.round(performance.now() - startTime);
        best = Math.min(best, result);
        $('#time').textContent = result;
        $('#best').textContent = best;
        game.textContent = result + ' ms';
        game.style.background = '#29384b';
        state = 0;
    }
};

$('#reset').onclick = () => {
    mode(1);
    best = Infinity;
    $('#time').textContent = $('#best').textContent = '---';
};

function updateColor() {
    colors.forEach(b => b.classList.toggle('selected',
        !$('#random').checked && b.style.backgroundColor === color));
}

colors.forEach(b => {
    b.onclick = () => {
        color = b.style.backgroundColor;
        $('#random').checked = false;
        updateColor();
    };
});

$('#random').onchange = updateColor;

function countdown(n) {
    message.textContent = n || '';

    if (n > 0) {
        timer = setTimeout(() => countdown(n - 1), 1000);
    } else {
        gameTime = Date.now();
        pause.disabled = false;
        showBall();
        ballTimer = setInterval(showBall, 600);
    }
}

function begin() {
    stop();
    resetBall();
    start.disabled = true;
    countdown(3);
}

start.onclick = begin;

$('#restart').onclick = () => {
    stop();
    resetBall();
    message.textContent = '';
};

pause.onclick = () => {
    if (pausedAt === null) {
        pausedAt = Date.now();
        clearInterval(ballTimer);
        area.classList.add('paused');
        message.textContent = '一時停止';
        pause.textContent = '再開';
    } else {
        gameTime += Date.now() - pausedAt;
        pausedAt = null;
        area.classList.remove('paused');
        message.textContent = '';
        pause.textContent = '一時停止';
        ballTimer = setInterval(showBall, 600);
    }
};

function showBall() {
    const elapsed = (Date.now() - gameTime) / 1000;
    let limit = 1;

    if (elapsed >= 20 || score >= 15) limit = 2;
    if (elapsed >= 45 || score >= 35) limit = 3;
    if (elapsed >= 90 || score >= 100) limit = 4;

    const balls = area.querySelectorAll('.ball');
    if (balls.length >= limit) return;

    const x = Math.random() * Math.max(0, area.clientWidth - 80);
    const y = Math.random() * Math.max(0, area.clientHeight - 80);

    for (const b of balls) {
        if (Math.hypot(x - b.offsetLeft, y - b.offsetTop) < 80) return;
    }

    const ball = document.createElement('button');
    ball.className = 'ball';
    ball.setAttribute('aria-label', 'ボール');

    const d = Math.floor(Math.random() * 5);
    const dx = [-x - 80, area.clientWidth - x, 0, 0, 0];
    const dy = [0, 0, -y - 80, area.clientHeight - y, 0];

    ball.style.left = x + 'px';
    ball.style.top = y + 'px';
    ball.style.setProperty('--x', dx[d] + 'px');
    ball.style.setProperty('--y', dy[d] + 'px');

    ball.style.setProperty('--color', $('#random').checked
        ? colors[Math.floor(Math.random() * colors.length)].style.backgroundColor
        : color);

    area.appendChild(ball);

    const appeared = Date.now() - gameTime;

    ball.onclick = () => {
        if (pausedAt !== null || !ball.isConnected) return;

        totalTime += Date.now() - gameTime - appeared;

        ball.remove();
        $('#score').textContent = ++score;

        if (score % 100 === 0) reward();
    };

    ball.onanimationend = e => {
        if (e.animationName !== 'move' || !ball.isConnected) return;

        ball.remove();
        $('#life').innerHTML = '<i></i>'.repeat(--life);

        if (life === 0) {
            stop();

            const average = score === 0
                ? '---'
                : Math.round(totalTime / score) + ' ms';

            message.textContent = score + ' 点\n平均反応時間：' + average;
        }
    };
}

function reward() {
    const space = Math.min(110, (window.innerWidth - area.clientWidth) / 2 - 18);

    for (let i = 0; i < 24; i++) {
        const piece = document.createElement('span');
        const side = i < 12 ? -1 : 1;

        piece.className = 'confetti';
        piece.style.left = side === -1 ? '-13px' : 'calc(100% + 7px)';
        piece.style.top = area.offsetTop + area.offsetHeight * (0.3 + Math.random() * 0.4) + 'px';
        piece.style.background = colors[i % colors.length].style.backgroundColor;

        piece.style.setProperty('--x', side * Math.max(0, space) * Math.random() + 'px');
        piece.style.setProperty('--y', (Math.random() - 0.5) * 240 + 'px');

        $('#ballGame').appendChild(piece);
        piece.onanimationend = () => piece.remove();
    }
}
