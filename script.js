import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
import { collection, doc, setDoc, addDoc, onSnapshot, updateDoc, getDocs} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

const firebaseConfig = {
    apikey:"AIzaSyC3ISm0PpIjZ49q0VsalYfEDetNhFs3afg",
    authDomain: "otakusocial-855ac.firebaseapp.com",
    projectId: "otakusocial-855ac",
    storageBucket: "otakusocial-855ac.appspot.com",
    messagingSenderId: "143851067707",
    appId: "1:143851067707:web:68d4b3b12f17f2707a7f1e",
    measurementId: "G-16GKMSW3RK"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);




let players = [];
let matches = [];

onSnapshot(collection(db, "players"), snapshot => {
    players = snapshot.docs.map(doc => doc.id);
    updatePlayerList();
});

onSnapshot(collection(db, "matches"), snapshot => {
    matches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    updateMatchUI();
    updateRanking();
})

async function addPlayer() {
    const name = document.getElementById("playerName").value.trim();
    if (name && !players.includes(name)) {
        await setDoc(doc(db, "players", name), {createAt: new Date()});
    }
}

function updatePlayerList() {
    const ul = document.getElementById("playerList");
    ul.innerHTML = "";
    players.forEach(p => {
        const li = document.createElement("li");
        li.textContent = p;
        ul.appendChild(li);
    });

    if (players.length >= 2) {
        generateMatches();

        document.getElementById("matchList").style.display = "block";
    }
}

async function generateMatches() {

    const matchCol = collection(db, "matches");

    const existing = await getDocs(matchCol);
    existing.forEach(async m => await updateDoc(doc(db, "matches", m.id), { deleted: true}));


    for (let i = 0; i < players.length; i++) {
        for (let j = i +1; j < players.length; j++) {
            const aller = {
                p1: players[i],
                p2: players[j],
                result: null,
                leg: "aller"
            };

            const retour = {
                p1: players[i],
                p2: players[j],
                result: null,
                leg: "retour"
            };
        
            
            await addDoc(matchCol, aller);
            await addDoc(matchCol, retour);
        }
    }
            

    
}

function updateMatchUI() {
    const container = document.getElementById("matchesContainer");
    const container1 = document.getElementById("matchesContainer1");
    container.innerHTML = "";
    container1.innerHTML = "";

    matches.forEach((match, index) => {
        if (match.deleted) return;

        const div = document.createElement("div");
        div.innerHTML = `${match.p1} VS ${match.p2} :
        <select onchange="updateResult('${match.id}', this.value)">
        <option value="" disabled ${match.result ? "": "selected"}>--</option>
        <option value="1-0"  ${match.result === "1-0" ?  "selected" : ""}>${match.p1} gagne</option>
        <option value="0-1"  ${match.result === "0-1" ?  "selected" : ""}>${match.p2} gagne</option>
        <option value="0.5-0.5" ${match.result === "0.5-0.5" ?  "selected" : ""}>Nul</option>
        </select>`;

        if (match.leg === "aller") container.appendChild(div);
        else container1.appendChild(div);
    })
}

async function updateResult(index, result) {
    await updateDoc(doc(db, "matches", id), {result});
}

let lastRanking = [];

function updateRanking() {
    const stats = {};
    players.forEach(p => stats[p] = { score: 0, win: 0, lose: 0, draw: 0});

    matches.forEach(m => {
        if (!m.result) return;
        const [s1, s2] = m.result.split("-").map(Number);
       
        stats[m.p1].score += s1;
        stats[m.p2].score += s2;

        if (s1 === s2) {
            stats[m.p1].draw++;
            stats[m.p2].draw++;
        } else if (s1 > s2) {
            stats[m.p1].win++;
            stats[m.p2].lose++;
        } else {
            stats[m.p2].win++;
            stats[m.p1].lose++;
        }
    });

    const ranking = [...players].sort((a, b) => stats[b].score - stats[a].score);

    const table = document.getElementById("rankingTable");
    table.innerHTML = `
    <tr>
        <th>#</th>
        <th>Joueur</th>
        <th>Score</th>
        <th>Victoire</th>
        <th>Nul</th>
        <th>Défaite</th>
        <th>Diff</th>
        <th>Evolution</th>
    </tr>`;
    ranking.forEach((p, i) => {
        const stat = stats[p];
        const diff = stat.win - stat.lose;

        let evolution = '';
        const lastIndex = lastRanking.indexOf(p);
        if (lastRanking.length) {
            if (lastIndex > i) evolution = '&#x2B06;';
            else if (lastIndex < i) evolution = '&#x2B07;';
            else evolution = '&#x27A1;';
        }
        const row = document.createElement("tr");
        row.innerHTML = `<td>${i + 1}</td>
        <td>${p}</td>
        <td>${stat.score}</td>
        <td>${stat.win}</td>
        <td>${stat.draw}</td>
        <td>${stat.lose}</td>
        <td>${diff >= 0 ? '+' : ''}${diff}</td>
        <td style="color:${evolution === '&#x2B06;' ? 'green' : evolution === '&#x2B07;' ? 'red': 'black'}">${evolution}</td>`;
        table.appendChild(row);
    });

    document.getElementById("marqueeText").textContent = "Classement : "+ ranking.map(p => `${p}   (${stats[p].score})pts          /`).join("");

    lastRanking = ranking;
}