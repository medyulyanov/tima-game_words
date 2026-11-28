document.addEventListener('DOMContentLoaded', () => {
    
    // --- УРОВНИ ---
    const gameLevels = [
        { word: "КОТ", image: "images/cat.jpg" },
        { word: "ДОМ", image: "images/house.png" },
        { word: "ЛЕС", image: "images/forest.png" },
        { word: "СЫР", image: "images/cheese.png" },
        { word: "МЯЧ", image: "images/ball.png" }
    ];

    let currentLevelIndex = 0;
    let levelsToPlay = []; 
    let draggedItem = null;
    let score = 0;

    // --- ИСПРАВЛЕНИЕ: Создаем один AudioContext на всю игру ---
    let audioCtx = null;

    // Элементы DOM
    const imageEl = document.getElementById('word-image');
    const slotsArea = document.getElementById('slots-area');
    const poolArea = document.getElementById('pool-area');
    const checkBtn = document.getElementById('check-btn');
    const scoreBoard = document.getElementById('score-board'); 

    function shuffleArray(array) {
        let currentIndex = array.length, randomIndex;
        while (currentIndex !== 0) {
            randomIndex = Math.floor(Math.random() * currentIndex);
            currentIndex--;
            [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
        }
        return array;
    }

    function loadLevel() {
        // --- ИСПРАВЛЕНИЕ: Разблокируем кнопку при загрузке нового уровня ---
        checkBtn.disabled = false;

        if (currentLevelIndex >= levelsToPlay.length) {
            setTimeout(() => {
                alert("Ура! Ты прошел все уровни! Твой счет: " + score);
                currentLevelIndex = 0;
                levelsToPlay = shuffleArray([...gameLevels]);
                score = 0;
                scoreBoard.textContent = `Счёт: ${score}`;
                loadLevel(); // Перезапускаем
            }, 100);
            return;
        }

        const currentLevel = levelsToPlay[currentLevelIndex];
        const word = currentLevel.word;

        slotsArea.innerHTML = '';
        poolArea.innerHTML = '';
        imageEl.src = currentLevel.image;
        
        let letters = word.split('');
        letters = shuffleArray(letters);

        // Создаем клетки
        for (let i = 0; i < word.length; i++) {
            const slot = document.createElement('div');
            slot.classList.add('slot');
            
            slot.addEventListener('dragover', (e) => {
                e.preventDefault();
                slot.style.borderColor = '#ffb74d';
                slot.style.backgroundColor = '#fff8e1';
            });
            slot.addEventListener('dragleave', () => {
                slot.style.borderColor = '#90a4ae';
                slot.style.backgroundColor = '#f5f5f5';
            });
            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                slot.style.borderColor = '#90a4ae';
                slot.style.backgroundColor = '#f5f5f5';
                if (draggedItem) {
                    if (slot.firstChild) poolArea.appendChild(slot.firstChild);
                    slot.appendChild(draggedItem);
                    playSound(true);
                }
            });

            slot.addEventListener('click', () => {
                if (slot.firstChild) {
                    poolArea.appendChild(slot.firstChild);
                    playSound(true);
                }
            });

            slotsArea.appendChild(slot);
        }

        // Создаем буквы
        letters.forEach(letter => {
            const tile = document.createElement('div');
            tile.classList.add('letter-tile');
            tile.textContent = letter;
            tile.draggable = true;

            tile.addEventListener('dragstart', () => {
                draggedItem = tile;
                setTimeout(() => tile.style.opacity = '0.4', 0);
            });
            tile.addEventListener('dragend', () => {
                draggedItem = null;
                tile.style.opacity = '1';
            });

            tile.addEventListener('click', () => {
                const emptySlot = Array.from(document.querySelectorAll('.slot')).find(s => !s.firstChild);
                if (emptySlot) {
                    emptySlot.appendChild(tile);
                    playSound(true);
                }
            });

            poolArea.appendChild(tile);
        });
    }

    poolArea.addEventListener('dragover', (e) => e.preventDefault());
    poolArea.addEventListener('drop', (e) => {
        e.preventDefault();
        if (draggedItem) poolArea.appendChild(draggedItem);
    });

    checkBtn.addEventListener('click', () => {
        const currentWord = levelsToPlay[currentLevelIndex].word;
        let assembledWord = '';
        const slots = document.querySelectorAll('.slot');
        
        slots.forEach(slot => {
            if (slot.firstChild) assembledWord += slot.firstChild.textContent;
        });

        if (assembledWord === currentWord) {
            playSound(true);
            speakWord(currentWord);
            slots.forEach(s => s.style.borderColor = '#66bb6a');
            
            score += 10;
            scoreBoard.textContent = `Счёт: ${score}`;

            // --- ИСПРАВЛЕНИЕ: Блокируем кнопку, чтобы не кликали повторно ---
            checkBtn.disabled = true;

            setTimeout(() => {
                currentLevelIndex++;
                loadLevel();
            }, 1500);

        } else if (assembledWord !== '') {
            playSound(false);
            slots.forEach(s => s.style.borderColor = '#ef5350');
            setTimeout(() => {
                slots.forEach(s => s.style.borderColor = '#90a4ae');
            }, 500);
        }
    });

    function speakWord(text) {
        if ('speechSynthesis' in window) {
            // Отменяем предыдущую речь, если она еще не закончилась
            window.speechSynthesis.cancel(); 
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ru-RU';
            utterance.rate = 0.8;
            window.speechSynthesis.speak(utterance);
        }
    }

    // --- ИСПРАВЛЕНИЕ: Безопасное создание звука ---
    function playSound(isSuccess) {
        try {
            // Создаем контекст только один раз при первом клике
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            // Если браузер поставил звук на паузу (политика автовоспроизведения)
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            if (isSuccess) {
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
                oscillator.stop(audioCtx.currentTime + 0.1);
            } else {
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
                oscillator.stop(audioCtx.currentTime + 0.3);
            }
            
            oscillator.start();
        } catch (e) {
            console.warn("Звук заблокирован браузером или произошла ошибка:", e);
        }
    }

    // Запуск
    levelsToPlay = shuffleArray([...gameLevels]);
    loadLevel();
});