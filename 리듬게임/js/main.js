// js/main.js

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');


const sceneManager = new SceneManager(canvas, ctx);


const loginScene = new LoginScene(sceneManager);
sceneManager.changeScene(loginScene);

let lastTime = 0;


function gameLoop(timestamp) {
    
    const deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

   
    sceneManager.update(deltaTime);
    sceneManager.draw();

    
    requestAnimationFrame(gameLoop);
}


requestAnimationFrame(gameLoop);