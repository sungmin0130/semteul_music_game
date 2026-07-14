// js/sceneManager.js
class SceneManager {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.currentScene = null;
    }

    changeScene(newScene) {
        if (this.currentScene && this.currentScene.exit) {
            this.currentScene.exit();
        }
        this.currentScene = newScene;
        if (this.currentScene.enter) {
            this.currentScene.enter();
        }
    }

    update(deltaTime) {
        if (this.currentScene) this.currentScene.update(deltaTime);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        if (this.currentScene) this.currentScene.draw(this.ctx);
    }
}

