class Scene {
    constructor(manager) {
        this.manager = manager;
    }
    enter() { }
    update(dt) { }
    draw(ctx) { }
    exit() { }
}


class LoginScene extends Scene {
    enter() {
        this.loginUI = document.getElementById('loginUI');
        this.loginUI.style.display = 'flex';

        this.studentIdInput = document.getElementById('studentIdInput');
        this.nameInput = document.getElementById('nameInput');
        this.startBtn = document.getElementById('startBtn');

        this.studentIdInput.value = '';
        this.nameInput.value = '';
        this.startBtn.innerText = "시작하기";
        this.startBtn.disabled = false;
        this.handleKeyDown = (e) => {
            if (e.key === 'Enter') this.attemptLogin();
        };
        window.addEventListener('keydown', this.handleKeyDown);
        this.handleClick = () => this.attemptLogin();
        this.startBtn.addEventListener('click', this.handleClick);
        this.studentIdInput.focus();
    }

    async attemptLogin() {
        const studentId = this.studentIdInput.value.trim();
        const name = this.nameInput.value.trim();

        if (!studentId || !name) {
            alert("학번과 이름을 모두 입력해주세요!");
            return;
        }


        this.startBtn.innerText = "데이터 확인 중...";
        this.startBtn.disabled = true;

        try {
            const userData = await window.loginUser(studentId, name);

 
            window.currentUser = userData;
            this.manager.changeScene(new SelectScene(this.manager));
        } catch (error) {
            console.error("로그인 에러:", error);
            alert("데이터베이스 연결에 실패했습니다. 다시 시도해주세요.");
            this.startBtn.innerText = "시작하기";
            this.startBtn.disabled = false;
        }
    }

    draw(ctx) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, 1280, 720);
    }

    exit() {
        this.loginUI.style.display = 'none';
        window.removeEventListener('keydown', this.handleKeyDown);
        this.startBtn.removeEventListener('click', this.handleClick);
    }
}

class SelectScene extends Scene {
    enter() {
        this.selectUI = document.getElementById('selectUI');
        this.selectUI.style.display = 'flex';
        this.songButtons = document.querySelectorAll('.song-btn');
        this.rankButtons = document.querySelectorAll('.rank-btn'); 
        this.lbUI = document.getElementById('leaderboardUI');
        this.lbList = document.getElementById('lbList');
        this.lbTitle = document.getElementById('lbTitle');
        this.lbCloseBtn = document.getElementById('lbCloseBtn');


        this.songClickHandler = (e) => {
            const selectedSong = e.target.getAttribute('data-song');
            if (selectedSong) this.manager.changeScene(new GameScene(this.manager, selectedSong));
        };
        this.songButtons.forEach(btn => btn.addEventListener('click', this.songClickHandler));

        this.rankClickHandler = async (e) => {
            const selectedSong = e.target.getAttribute('data-song');
            this.lbTitle.innerText = `🏆 ${selectedSong.toUpperCase()} TOP 5`;
            this.lbList.innerHTML = "데이터를 불러오는 중...";
            this.lbUI.style.display = 'flex'; 

            try {
                const topScores = await window.getTopScores(selectedSong);
                this.lbList.innerHTML = "";
                if (topScores.length === 0) {
                    this.lbList.innerHTML = "아직 등록된 기록이 없습니다.<br>첫 1등에 도전하세요!";
                } else {
                    topScores.forEach((data, index) => {
                        const colors = ["gold", "silver", "#cd7f32", "#000000", "#000000"];
                        this.lbList.innerHTML += `<div style="color: ${colors[index]}">${index + 1}위: ${data.name} - <b>${data.score}</b>점 [${data.rank}]</div>`;
                    });
                }
            } catch (error) {
                this.lbList.innerHTML = "데이터를 불러오지 못했습니다.";
            }
        };
        this.rankButtons.forEach(btn => btn.addEventListener('click', this.rankClickHandler));

        this.closeLbHandler = () => { this.lbUI.style.display = 'none'; };
        this.lbCloseBtn.addEventListener('click', this.closeLbHandler);
    }

    draw(ctx) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, 1280, 720);
    }

    exit() {
        this.selectUI.style.display = 'none';
        this.lbUI.style.display = 'none';
        this.songButtons.forEach(btn => btn.removeEventListener('click', this.songClickHandler));
        this.rankButtons.forEach(btn => btn.removeEventListener('click', this.rankClickHandler));
        this.lbCloseBtn.removeEventListener('click', this.closeLbHandler);
    }
}

class GameScene extends Scene {
    constructor(manager, songId) {
        super(manager);
        this.songId = songId;

        this.notes = [];
        this.audio = null;
        this.combo = 0;
        this.maxCombo = 0;
        this.score = 0;
        this.judgments = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
        this.isLoaded = false;
        this.isEnding = false;
        this.isPaused = false;

        this.MAX_TOTAL_SCORE = 100000;
        this.scorePerPerfect = 0;
        this.leaderboard = [];

        this.currentJudgmentText = "";
        this.judgmentColor = "white";
        this.judgmentTimer = 0;
        this.judgmentScale = 1.0;
        this.laneEffects = { LEFT: 0, UP: 0, DOWN: 0, RIGHT: 0 };

        this.bgImage = new Image();
        this.bgImage.src = `images/${this.songId}_bg.jpg`;
    }

    async enter() {
        this.audio = new Audio(`music/${this.songId}.mp3`);
        this.pauseUI = document.getElementById('pauseUI');
        this.resumeBtn = document.getElementById('resumeBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.quitBtn = document.getElementById('quitBtn');

        this.resumeHandler = () => this.togglePause();
        this.restartHandler = () => {
            this.audio.pause();
            this.manager.changeScene(new GameScene(this.manager, this.songId));
        };
        this.quitHandler = () => {
            this.audio.pause();
            this.manager.changeScene(new SelectScene(this.manager));
        };

        this.resumeBtn.addEventListener('click', this.resumeHandler);
        this.restartBtn.addEventListener('click', this.restartHandler);
        this.quitBtn.addEventListener('click', this.quitHandler);

        window.getTopScores(this.songId).then(scores => {
            this.leaderboard = scores;
        }).catch(err => console.error("인게임 랭킹 로드 실패:", err));

        try {
            const response = await fetch(`beatmaps/${this.songId}_normal.json`);
            const beatmapData = await response.json();

            this.notes = beatmapData.map(data => new Note(data.time, data.lane));

            if (this.notes.length > 0) {
                this.scorePerPerfect = this.MAX_TOTAL_SCORE / this.notes.length;
            }

            this.isLoaded = true;
            this.keyHandler = this.handleInput.bind(this);
            window.addEventListener('keydown', this.keyHandler);
            this.audio.play();
        } catch (error) {
            console.error("파일 로드 에러:", error);
            alert(`음원이나 채보 파일을 찾을 수 없습니다! (${this.songId})`);
        }
    }

    togglePause() {
        if (!this.isLoaded || this.isEnding) return;
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            this.audio.pause();
            this.pauseUI.style.display = 'flex';
        } else {
            this.audio.play();
            this.pauseUI.style.display = 'none';
        }
    }

    handleInput(e) {
        if (e.key === 'Escape') {
            this.togglePause();
            return;
        }

        if (!this.isLoaded || this.isPaused) return;

        let targetLaneKey = null;
        for (const [key, value] of Object.entries(LANES)) {
            if (value.keys.includes(e.key)) targetLaneKey = key;
        }

        if (!targetLaneKey) return;

        this.laneEffects[targetLaneKey] = 0.15; 

        const currentTime = this.audio.currentTime;
        const note = this.notes.find(n => n.isActive && n.lane === LANES[targetLaneKey]);
        if (!note) return;

        const diff = Math.abs(note.targetTime - currentTime);
        let result = "MISS";

        if (diff <= JUDGE_WINDOW.PERFECT) result = "PERFECT";
        else if (diff <= JUDGE_WINDOW.GREAT) result = "GREAT";
        else if (diff <= JUDGE_WINDOW.GOOD) result = "GOOD";

        this.applyJudgment(result, note);
    }

    applyJudgment(result, note) {
        note.isActive = false;
        this.judgments[result]++;

        if (result === "MISS") {
            this.combo = 0;
        } else {
            this.combo++;
            this.maxCombo = Math.max(this.maxCombo, this.combo);

            let gainedScore = 0;
            if (result === "PERFECT") gainedScore = this.scorePerPerfect;
            else if (result === "GREAT") gainedScore = this.scorePerPerfect * 0.8;
            else if (result === "GOOD") gainedScore = this.scorePerPerfect * 0.6;

            this.score += gainedScore;
        }


        this.currentJudgmentText = result;
        this.judgmentTimer = 0.5; 
        this.judgmentScale = 1.4; 

        const colors = { PERFECT: "cyan", GREAT: "lime", GOOD: "yellow", MISS: "red" };
        this.judgmentColor = colors[result];
    }

    update(deltaTime) {
        if (!this.isLoaded || this.isPaused) return;

        const currentTime = this.audio.currentTime;
        this.notes.forEach(note => {
            const result = note.update(currentTime);
            if (result === "MISS") this.applyJudgment(result, note);
        });


        for (const lane in this.laneEffects) {
            if (this.laneEffects[lane] > 0) {
                this.laneEffects[lane] -= deltaTime;
            }
        }


        if (this.judgmentTimer > 0) {
            this.judgmentTimer -= deltaTime;
            this.judgmentScale += (1.0 - this.judgmentScale) * 15 * deltaTime;
        } else {
            this.currentJudgmentText = ""; 
        }

        const allNotesDone = this.notes.length > 0 && this.notes.every(n => !n.isActive);

        if ((this.audio.ended || allNotesDone) && !this.isEnding) {
            this.isEnding = true;
            setTimeout(() => {
                const finalScore = Math.round(this.score);
                this.manager.changeScene(new ResultScene(this.manager, finalScore, this.maxCombo, this.judgments, this.songId));
            }, 2000);
        }
    }

    draw(ctx) {
        if (!this.isLoaded) {
            ctx.fillStyle = "white";
            ctx.font = "30px Arial";
            ctx.fillText("음원 및 채보 로딩 중...", 250, 360);
            return;
        }

        ctx.clearRect(0, 0, 1280, 720); 

        if (this.bgImage.complete && this.bgImage.naturalHeight !== 0) {
            ctx.drawImage(this.bgImage, 0, 0, 1280, 720);
        } else {
           
            ctx.fillStyle = "#2c243b";
            ctx.fillRect(0, 0, 1280, 720);
        }

        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(0, 0, 1280, 720);

        const laneKeys = ["LEFT", "UP", "DOWN", "RIGHT"];
        laneKeys.forEach((lane, index) => {
            const x = LANES[lane].x;
            const width = LANES[lane].width;

            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, 0, width, 720);

    
            if (this.laneEffects[lane] > 0) {
                let grad = ctx.createLinearGradient(x, 0, x, 600);
                grad.addColorStop(0, "rgba(0, 255, 255, 0.0)");
                grad.addColorStop(1, "rgba(0, 255, 255, 0.25)"); 
                ctx.fillStyle = grad;
                ctx.fillRect(x, 0, width, 600);

   
                ctx.fillStyle = "rgba(0, 255, 255, 0.6)";
                ctx.fillRect(x, 590, width, 10);
            }
        });


        ctx.fillStyle = "white";
        ctx.fillRect(0, 600, 1280, 5);

        ctx.save(); 
        ctx.textAlign = "center";
        ctx.font = "bold 30px Arial";
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";

     
        ctx.fillText("A", LANES.LEFT.x + LANES.LEFT.width / 2, 650);
        ctx.fillText("S", LANES.UP.x + LANES.UP.width / 2, 650);
        ctx.fillText("K", LANES.DOWN.x + LANES.DOWN.width / 2, 650);
        ctx.fillText("L", LANES.RIGHT.x + LANES.RIGHT.width / 2, 650);

        ctx.restore(); 

      
        this.notes.forEach(note => note.draw(ctx));

        
        if (this.currentJudgmentText !== "") {
            ctx.save();
            ctx.textAlign = "center";
            ctx.fillStyle = this.judgmentColor;

           
            ctx.translate(640, 300);
            ctx.scale(this.judgmentScale, this.judgmentScale);

            ctx.font = "italic bold 40px Arial";
            ctx.shadowBlur = 15;
            ctx.shadowColor = this.judgmentColor; 
            ctx.fillText(this.currentJudgmentText, 0, 0);
            ctx.restore();
        }

      
        if (this.combo > 0) {
            ctx.textAlign = "center";
            ctx.fillStyle = "white";
            ctx.font = "bold 28px Arial";
            ctx.fillText(`${this.combo} COMBO`, 640, 360);
        }

      
        ctx.textAlign = "left";
        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.fillText(`Score: ${Math.round(this.score)}`, 50, 40);

        ctx.fillStyle = "gold";
        ctx.font = "bold 22px Arial";
        ctx.fillText("🏆 TOP 5", 50, 150);

        if (this.leaderboard.length === 0) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
            ctx.font = "16px Arial";
            ctx.fillText("기록 불러오는 중...", 50, 190);
        } else {
            this.leaderboard.forEach((data, index) => {
                const colors = ["gold", "silver", "#cd7f32", "#ffffff", "#ffffff"];
                ctx.fillStyle = colors[index];
                ctx.font = "bold 16px Arial";
                ctx.fillText(`${index + 1}. ${data.name}`, 50, 190 + (index * 45));
                ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
                ctx.font = "14px Arial";
                ctx.fillText(`${data.score}점`, 70, 210 + (index * 45)); // 40 -> 70
            });
        }

     
        if (this.isPaused) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
            ctx.fillRect(0, 0, 1280, 720);
        }
    }

exit() {
        if (this.keyHandler) {
            window.removeEventListener('keydown', this.keyHandler);
            this.keyHandler = null;
        }
        if (this.audio) {
            this.audio.pause();
            this.audio.currentTime = 0; 
            this.audio = null;
        }
        if (this.pauseUI) {
            this.pauseUI.style.display = 'none';
            this.resumeBtn.removeEventListener('click', this.resumeHandler);
            this.restartBtn.removeEventListener('click', this.restartHandler);
            this.quitBtn.removeEventListener('click', this.quitHandler);
        }
    }
}

class ResultScene extends Scene {
    
    constructor(manager, score, maxCombo, judgments, songId) {
        super(manager);
        this.score = score;
        this.maxCombo = maxCombo;
        this.judgments = judgments;
        this.songId = songId; 
        this.rank = this.calculateRank();
        this.saveStatus = "데이터베이스에 저장 중...";
        this.feedbackText = this.generateAIFeedback();
    }

    
    calculateRank() {
        const totalNotes = this.judgments.PERFECT + this.judgments.GREAT + this.judgments.GOOD + this.judgments.MISS;
        if (totalNotes === 0) return "F";

        const accuracy = (this.judgments.PERFECT + (this.judgments.GREAT * 0.8) + (this.judgments.GOOD * 0.6)) / totalNotes;

        if (accuracy >= 0.95) return "S";
        if (accuracy >= 0.80) return "A";
        if (accuracy >= 0.70) return "B";
        if (accuracy >= 0.50) return "C";
        return "D";
    }

  
    generateAIFeedback() {
        const totalNotes = this.judgments.PERFECT + this.judgments.GREAT + this.judgments.GOOD + this.judgments.MISS;
        if (totalNotes === 0) return "플레이 기록이 없습니다.";

        const perfectRate = this.judgments.PERFECT / totalNotes;
        const missRate = this.judgments.MISS / totalNotes;
        const sloppyRate = (this.judgments.GREAT + this.judgments.GOOD) / totalNotes;

        
        if (this.maxCombo === totalNotes && totalNotes > 0) {
            return "💡 AI 분석: PERFECT! 더 이상 가르칠 것이 없는 완벽한 플레이(Full Combo)입니다.";
        } else if (missRate > 0.3) {
            return "💡 AI 분석: Miss 비율이 높습니다. 키보드 위치를 확인하고 노트 낙하 속도에 적응해 보세요!";
        } else if (sloppyRate > 0.4) {
            return "💡 AI 분석: 타이밍이 살짝씩 어긋납니다. 시각보다 노래의 '비트' 소리에 귀를 기울여보세요.";
        } else if (perfectRate > 0.8) {
            return "💡 AI 분석: 정확도가 매우 훌륭합니다! 조금만 더 집중하면 풀 콤보도 가능합니다.";
        } else {
            return "💡 AI 분석: 무난한 플레이입니다. 꾸준히 연습하여 S 랭크에 도전해 보세요!";
        }
    }

    async enter() {
        try {
            const user = window.currentUser;
           
            const isNewBest = await window.saveGameResult(
                user.studentId,
                user.name,
                user.bestScore,
                this.score,
                this.maxCombo,
                this.judgments,
                this.rank,
                this.songId
            );

            this.saveStatus = isNewBest ? "🔥최고 점수 갱신! 저장 완료🔥" : "기록 저장 완료!";

            window.currentUser.bestScore = Math.max(user.bestScore, this.score);
            window.currentUser.playCount += 1;

        } catch (error) {
            console.error("저장 에러:", error);
            this.saveStatus = "저장 실패 (인터넷 연결 확인)";
        }

        this.handleKeyDown = (e) => {
            if (e.key === 'Enter') {
                this.manager.changeScene(new LoginScene(this.manager)); 
            }
        };
        window.addEventListener('keydown', this.handleKeyDown);
    }

    draw(ctx) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillRect(0, 0, 1280, 720);

        ctx.textAlign = "center";

        ctx.fillStyle = "white";
        ctx.font = "50px Arial";
        ctx.fillText("GAME CLEAR!", 640, 100);

        const rankColors = { "S": "gold", "A": "lime", "B": "deepskyblue", "C": "orange", "D": "red", "F": "gray" };
        ctx.fillStyle = rankColors[this.rank];
        ctx.font = "bold 80px Arial";
        ctx.fillText(`Rank: ${this.rank}`, 640, 200);

        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.fillText(`Score: ${this.score}`, 640, 270);
        ctx.fillText(`Max Combo: ${this.maxCombo}`, 640, 320);

        ctx.font = "24px Arial";
        ctx.fillStyle = "cyan"; ctx.fillText(`Perfect: ${this.judgments.PERFECT}`, 640, 380);
        ctx.fillStyle = "lime"; ctx.fillText(`Great: ${this.judgments.GREAT}`, 640, 420);
        ctx.fillStyle = "yellow"; ctx.fillText(`Good: ${this.judgments.GOOD}`, 640, 460);
        ctx.fillStyle = "red"; ctx.fillText(`Miss: ${this.judgments.MISS}`, 640, 500);

       
        ctx.fillStyle = "#ff99ff";
        ctx.font = "bold 20px Arial";
        ctx.fillText(this.feedbackText, 640, 580);

        
        ctx.fillStyle = "yellow";
        ctx.font = "20px Arial";
        ctx.fillText(this.saveStatus, 640, 640);

        ctx.fillStyle = "white";
        ctx.fillText("Enter 키를 누르면 로그인 화면으로 돌아갑니다.", 640, 680);

        ctx.textAlign = "left";
    }

    exit() {
        window.removeEventListener('keydown', this.handleKeyDown);
    }
}
