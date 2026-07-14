import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, arrayUnion, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCbRLxT9X3nEaMrvaqvRFbbBcRMLZdlgAQ",
    authDomain: "music-game-2de0f.firebaseapp.com",
    databaseURL: "https://music-game-2de0f-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "music-game-2de0f",
    storageBucket: "music-game-2de0f.firebasestorage.app",
    messagingSenderId: "323478679546",
    appId: "1:323478679546:web:3fda2929deb82f02fcbe43",
    measurementId: "G-79R4NB3WBD"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);


export async function loginUser(studentId, name) {

    const userRef = doc(db, "players", studentId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
       
        console.log("기존 유저 정보 불러오기 성공:", userSnap.data());
        return userSnap.data();
    } else {
       
        const newUser = {
            studentId: studentId,
            name: name,
            bestScore: 0,
            playCount: 0,
            createdAt: new Date().toISOString(),
            lastPlay: new Date().toISOString(),
            history: []
        };
        
        await setDoc(userRef, newUser);
        console.log("새 유저 생성 완료:", newUser);
        return newUser;
    }
}

window.loginUser = loginUser;


export async function saveGameResult(studentId, name, currentBestScore, newScore, maxCombo, judgments, rank, songId) {
    const userRef = doc(db, "players", studentId);
    const isNewBest = newScore > currentBestScore;
    const finalBestScore = isNewBest ? newScore : currentBestScore;

    const historyItem = { song: songId, score: newScore, rank: rank, date: new Date().toISOString() };
    await updateDoc(userRef, {
        bestScore: finalBestScore,
        playCount: window.currentUser.playCount + 1,
        lastPlay: new Date().toISOString(),
        history: arrayUnion(historyItem)
    });

  
    const lbRef = doc(db, "leaderboards", songId, "scores", studentId);
    const lbDoc = await getDoc(lbRef);
    if (!lbDoc.exists() || lbDoc.data().score < newScore) {
        await setDoc(lbRef, {
            name: name,
            score: newScore,
            rank: rank,
            date: new Date().toISOString()
        });
    }
    return isNewBest;
}
window.saveGameResult = saveGameResult;

export async function getTopScores(songId) {
    
    const q = query(collection(db, "leaderboards", songId, "scores"), orderBy("score", "desc"), limit(5));
    const querySnapshot = await getDocs(q);
    let results = [];
    querySnapshot.forEach((doc) => results.push(doc.data()));
    return results;
}
window.getTopScores = getTopScores;