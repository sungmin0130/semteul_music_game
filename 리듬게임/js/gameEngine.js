const JUDGE_WINDOW = {
    PERFECT: 0.05,
    GREAT: 0.10,
    GOOD: 0.15
};


const SCORE_SYSTEM = {
    PERFECT: 1000,
    GREAT: 700,
    GOOD: 400,
    MISS: 0
};


const LANES = {
    LEFT: { x: 440, width: 100, keys: ['a', 'A'] },
    UP: { x: 540, width: 100, keys: ['s', 'S'] },
    DOWN: { x: 640, width: 100, keys: ['k', 'K'] },
    RIGHT: { x: 740, width: 100, keys: ['l', 'L'] }
};

class Note {
    constructor(time, laneKey) {
        this.targetTime = time;      
        this.lane = LANES[laneKey]; 
        this.y = -50;                
        this.speed = 400;            
        this.isActive = true;        
    }

    update(currentTime) {
        
        const timeDiff = this.targetTime - currentTime;
        this.y = 600 - (timeDiff * this.speed);

         
        if (timeDiff < -JUDGE_WINDOW.GOOD && this.isActive) {
            this.isActive = false;
            return "MISS";
        }
        return null;
    }

    draw(ctx) {
        if (!this.isActive) return;
        ctx.fillStyle = "cyan";
        ctx.fillRect(this.lane.x, this.y, 100, 20);
    }
}