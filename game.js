(function(){
    // ---------- ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ----------
    let cheatMode = false, cleanSnapshot = null;
    let godMode = false;
    let summerMode = false; // флаг летнего обновления
    let currentGameLevel = 1, levelCompleted = false, portal = null;
    let currentDifficulty = 5;
    const difficultySlider = document.getElementById('difficultySlider');
    const difficultyValue = document.getElementById('difficultyValue');
    difficultySlider.addEventListener('input', () => { currentDifficulty = parseInt(difficultySlider.value); difficultyValue.textContent = currentDifficulty; addCombatLog(`⚙️ Сложность ${currentDifficulty}`); });
    
    let ufoActive = false;
    let tankActive = false;
    let savedWorld = null;
    let ufoEnemies = [];
    let tankEnemies = [];
    let soldierImg = new Image();
    soldierImg.src = "https://static.vecteezy.com/system/resources/previews/035/878/287/non_2x/ai-generated-soldier-holding-isolated-on-transparent-background-free-png.png";
    let ufoPortal = null;
    let tankPortal = null;
    let memoryShards = 0;
    let heroicForm = false;
    let previousWeaponBeforeSphere = null;
    let echoMode = false;
    let echoWave = 0;
    let memoryQuestsUnlocked = false;
    let ashRouteChoice = null;
    let choiceOptions = null;
    let appleBuffRemaining = 0;
    let appleBuffAtkBonus = 0;
    let currentEnemyReference = null;
    
    let player = {
        x: 10, y: 7,
        hp: 100, maxHp: 100,
        mp: 50, maxMp: 50,
        atk: 28, def: 12, mag: 20,
        level: 1, xp: 0, gold: 50,
        inventory: [],
        weapon: null, armor: null, accessory: null,
        talisman: null, sphere: null,
        learnedSpells: ["Огненный шар", "Исцеление"]
    };
    
    let map = [], npcs = [], enemies = [], puzzles = [], chests = [], resources = [];
    let questsDB = {
        "altar_riddle": { name: "Тайна алтарей", desc: "Активируйте три алтаря в правильном порядке", completed: false, reward: { xp: 150, item: "Ключ Этерии", gold: 50 } },
        "golem_defeat": { name: "Каменный страж", desc: "Победите голема", completed: false, reward: { xp: 200, item: "Каменная броня", gold: 80 } },
        "mana_crystals": { name: "Собиратель кристаллов", desc: "Принесите 3 кристалла маны", completed: false, reward: { xp: 100, spell: "Ледяная стрела", gold: 30 } },
        "spider_queen": { name: "Королева пауков", desc: "Уничтожьте королеву", completed: false, reward: { xp: 300, item: "Яд паука", gold: 120 } },
        "memory_path_1": { name: "Дорога Пепельных Знамен: Призыв", desc: "Найдите Хранителя Памяти и узнайте о древнем конфликте.", completed: false, reward: { xp: 120, shards: 1 } },
        "memory_path_2": { name: "Дорога Пепельных Знамен: Знамя Света", desc: "Сразитесь с командиром Света в Полях Отголосков.", completed: false, reward: { xp: 150, shards: 2 } },
        "memory_path_3": { name: "Дорога Пепельных Знамен: Знамя Пепла", desc: "Выберите сторону и приведите свою историю к новой развязке.", completed: false, reward: { xp: 150, shards: 2 } },
        "memory_path_4": { name: "Дорога Пепельных Знамен: Память героев", desc: "Соберите 3 Осколка Памяти, чтобы почтить павших.", completed: false, reward: { xp: 180, shards: 3 } },
        "memory_path_5": { name: "Дорога Пепельных Знамен: Последний приказ", desc: "Победите легендарного командующего и завершите древний ритуал.", completed: false, reward: { xp: 220, shards: 3 } },
        "memory_path_6": { name: "Дорога Пепельных Знамен: Выбор памяти", desc: "Примите решение, которое повлияет на концовку ивента.", completed: false, reward: { xp: 200, shards: 2 } },
        "memory_path_7": { name: "Дорога Пепельных Знамен: Тайная кат-сцена", desc: "Активируйте секретную сцену, завершив все пути.", completed: false, reward: { xp: 250, shards: 5 } }
    };
    let activeQuests = ["altar_riddle", "golem_defeat", "mana_crystals", "spider_queen"];
    
    let gameState = "explore";
    let currentEnemy = null, battleTurn = "player", dialogueNPC = null;
    let combatLog = [];
    let selectedInvIndex = -1;
    let shopInventory = [], selectedShopIndex = -1, craftRecipes = [], selectedCraftIndex = -1;
    
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const TILE_SIZE = 40;
    const MAP_W = 20, MAP_H = 15;
    const W = canvas.width = MAP_W * TILE_SIZE;
    const H = canvas.height = MAP_H * TILE_SIZE;
    
    const TILE = { GRASS:0, STONE:1, WATER:2, WOOD:3, ALTAR:4, CAVE:5, FLOWER:6, TOWN:7, UFO_PORTAL:8, MEMORIAL:9, TANK:10 };
    const tileColors = { 0:"#6f9e6f",1:"#8b8b8b",2:"#4a90e2",3:"#6b4c3b",4:"#c9944c",5:"#5d4a37",6:"#b57a4f",7:"#dbb45c",8:"#aa66ff",9:"#4a5f7a",10:"#4c5d66" };
    
    let waterOffset = 0;
    setInterval(() => { waterOffset = (waterOffset + 0.2) % (Math.PI * 2); }, 150);
    
    let grassDetails = [];
    function initGrassDetails() {
        grassDetails = [];
        for(let y=0; y<MAP_H; y++) {
            grassDetails[y] = [];
            for(let x=0; x<MAP_W; x++) {
                let details = [];
                for(let i=0;i<12;i++) details.push({ x: Math.random()*TILE_SIZE, y: Math.random()*TILE_SIZE });
                grassDetails[y][x] = details;
            }
        }
    }

    function spawnTargets(count) {
        let spawned = 0;
        for(let i=0;i<count;i++) {
            let tries=0; 
            while(tries<200) {  // увеличено с 50 на 200 попыток
                let x=Math.floor(Math.random()*(MAP_W-2))+1; 
                let y=Math.floor(Math.random()*(MAP_H-2))+1; 
                tries++;
                // проверяем, нет ли уже врага или игрока на этой позиции
                if(!enemies.find(e=>e.x===x&&e.y===y) && !(player.x===x&&player.y===y)) {
                    enemies.push({ x, y, name: 'Мишень', hp:30, maxHp:30, atk:0, def:999, xp:0, gold:0, icon:'🎯', type:'target' });
                    spawned++;
                    break;
                }
            }
        }
        addCombatLog(`🎯 Запущено ${spawned}/${count} Мишеней. Побеждайте их только Водяным пистолетом.`);
        if(spawned < count) addCombatLog(`⚠️ Не удалось разместить ${count-spawned} мишеней (нет свободного места).`);
        draw(); updateUI();
    }

    function tryUpgradeHero() {
        if(memoryShards >= 8 && !heroicForm) {
            memoryShards -= 8; heroicForm = true; player.isHeroic = true; player.level += 1; player.maxHp += 40; player.hp = player.maxHp; player.atk += 8; player.def += 6; player.mag += 6;
            addCombatLog('🔱 Вы стали Геройским персонажем! Откройте способность "Маг лета".');
            document.getElementById('upgradeHeroBtn').style.display = 'none';
            updateUI(); draw();
        } else addCombatLog('Не хватает Осколков лета.');
    }
    
    function drawTile(x, y, type) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const size = TILE_SIZE;
        ctx.fillStyle = tileColors[type];
        ctx.fillRect(px, py, size-1, size-1);
        ctx.fillStyle = "rgba(0,0,0,0.15)";
        ctx.fillRect(px, py, size-1, 3);
        ctx.fillRect(px, py, 3, size-1);
        switch(type) {
            case TILE.GRASS:
                ctx.fillStyle = "#8bc34a";
                for(let d of grassDetails[y][x]) ctx.fillRect(px+d.x, py+d.y, 2, 4);
                ctx.fillStyle = "#cddc39";
                for(let i=0;i<4;i++) ctx.fillRect(px+Math.random()*size, py+Math.random()*size, 1, 3);
                ctx.fillStyle = "#ffeb3b";
                for(let i=0;i<2;i++) { let cx=px+5+Math.random()*(size-10), cy=py+5+Math.random()*(size-10); ctx.beginPath(); ctx.arc(cx,cy,2,0,Math.PI*2); ctx.fill(); }
                break;
            case TILE.STONE:
                ctx.fillStyle = "#6d6d6d";
                for(let i=0;i<8;i++) ctx.fillRect(px+Math.random()*size, py+Math.random()*size, 3, 2);
                ctx.fillStyle = "#4a4a4a";
                ctx.fillRect(px+8, py+12, 8, 3); ctx.fillRect(px+20, py+25, 6, 4);
                ctx.fillStyle = "#2c2c2c";
                ctx.fillRect(px+14, py+8, 4, 8);
                break;
            case TILE.WATER:
                ctx.save();
                ctx.globalAlpha = 0.7;
                ctx.fillStyle = "#4fc3f7";
                for(let i=0;i<5;i++) {
                    let wx = px+5+Math.sin(waterOffset+i)*8;
                    let wy = py+10+Math.cos(waterOffset*0.8+i)*5;
                    ctx.beginPath();
                    ctx.ellipse(wx, wy, 6, 3, 0, 0, Math.PI*2);
                    ctx.fill();
                }
                ctx.restore();
                ctx.fillStyle = "#b3e5fc";
                for(let i=0;i<3;i++) { ctx.beginPath(); ctx.ellipse(px+15+i*8, py+25, 5, 2, 0, 0, Math.PI*2); ctx.fill(); }
                break;
            case TILE.WOOD:
                ctx.fillStyle = "#a5673f";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 12, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#7d4a2a";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 8, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#4a2a12";
                for(let i=0;i<3;i++) ctx.fillRect(px+16+i*4, py+12, 2, 16);
                break;
            case TILE.ALTAR:
                ctx.fillStyle = "#e0a878";
                ctx.fillRect(px+10, py+10, 20, 20);
                ctx.fillStyle = "#ffd54f";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 10, 0, Math.PI*2); ctx.fill();
                ctx.shadowBlur = 12;
                ctx.shadowColor = "#ffaa33";
                ctx.fillStyle = "#ffb74d";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 6, 0, Math.PI*2); ctx.fill();
                ctx.shadowBlur = 0;
                for(let i=0;i<4;i++) ctx.fillRect(px+18, py+8+i*6, 4, 3);
                break;
            case TILE.CAVE:
                ctx.fillStyle = "#5d4a37";
                ctx.fillRect(px+5, py+5, 30, 30);
                ctx.fillStyle = "#3a2a1f";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 14, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#1e140e";
                for(let i=0;i<3;i++) ctx.fillRect(px+12+i*8, py+20, 4, 8);
                break;
            case TILE.FLOWER:
                ctx.fillStyle = "#8d6b53";
                ctx.fillRect(px, py, size-1, size-1);
                ctx.fillStyle = "#ffb74d";
                for(let i=0;i<5;i++) { let angle=i*Math.PI*2/5; let cx=px+size/2+Math.cos(angle)*8, cy=py+size/2+Math.sin(angle)*8; ctx.beginPath(); ctx.arc(cx,cy,3,0,Math.PI*2); ctx.fill(); }
                ctx.fillStyle = "#fdd835";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 3, 0, Math.PI*2); ctx.fill();
                break;
            case TILE.TOWN:
                ctx.fillStyle = "#dbb45c";
                ctx.fillRect(px, py, size-1, size-1);
                ctx.fillStyle = "#aa8844";
                ctx.fillRect(px+12, py+8, 16, 24);
                ctx.fillStyle = "#f5c542";
                ctx.fillRect(px+18, py+12, 4, 8);
                for(let i=0;i<3;i++) ctx.fillRect(px+8+i*8, py+28, 4, 6);
                break;
            case TILE.MEMORIAL:
                ctx.fillStyle = "#4a5f7a";
                ctx.fillRect(px, py, size-1, size-1);
                ctx.fillStyle = "#89a8ff";
                ctx.fillRect(px+10, py+6, 20, 8);
                ctx.fillRect(px+10, py+24, 20, 8);
                ctx.fillStyle = "rgba(255,255,255,0.35)";
                ctx.fillRect(px+14, py+8, 12, 20);
                break;
            case TILE.TANK:
                ctx.fillStyle = "#3f4a57";
                ctx.fillRect(px, py, size-1, size-1);
                ctx.fillStyle = "#9aaab9";
                ctx.fillRect(px+6, py+18, 28, 10);
                ctx.fillRect(px+12, py+10, 16, 8);
                ctx.fillStyle = "#2b3340";
                ctx.fillRect(px+8, py+26, 8, 4);
                ctx.fillRect(px+24, py+26, 8, 4);
                ctx.fillStyle = "#d8d8d8";
                ctx.fillRect(px+26, py+14, 10, 4);
                break;
            case TILE.UFO_PORTAL:
                ctx.fillStyle = "#9c27b0";
                ctx.fillRect(px, py, size-1, size-1);
                ctx.fillStyle = "#ce93d8";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 12, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#e1bee7";
                ctx.beginPath(); ctx.arc(px+size/2, py+size/2, 8, 0, Math.PI*2); ctx.fill();
                break;
        }
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fillRect(px+2, py+2, size-6, 3);
    }
    
    function addCombatLog(msg) { 
        combatLog.unshift(msg);
        if(combatLog.length>8) combatLog.pop();
        document.getElementById('combatLog').innerHTML = combatLog.map(m=>`⚔️ ${m}`).join('<br>');
    }

    function giveGold(amount){ player.gold += amount; updateUI(); addCombatLog(`💰 Чит: +${amount} золота`); }
    function giveSphereCheat(){ addItem({ name: 'Сфера лета', type: 'sphere', defBonus:2, quantity:1 }); addCombatLog('✨ Чит: добавлена Сфера лета'); }
    function giveWatergunCheat(){ player.weapon = { name: 'Водяной пистолет', type: 'watergun', dmg:67 }; applyEquipmentBonuses(); updateUI(); addCombatLog('🔫 Чит: вы получили Водяной пистолет'); }
    function giveShardsCheat(n){ memoryShards += n; updateUI(); addCombatLog(`🔷 Чит: +${n} Осколков лета`); }
    function toggleGodMode(){ godMode = !godMode; addCombatLog(godMode ? '🛡️ Режим неуязвимости включён' : '🛡️ Режим неуязвимости выключен'); }
    function teleportRandom(){ let tries=0; while(tries<50){ let x=Math.floor(Math.random()*MAP_W), y=Math.floor(Math.random()*MAP_H); if(map[y][x]===0){ player.x=x; player.y=y; addCombatLog(`📍 Чит: телепорт на ${x},${y}`); updateUI(); draw(); break; } tries++; } }

    // Переключатель летнего режима: визуалы + сезонные предметы
    function toggleSummer() {
        summerMode = !summerMode;
        document.body.classList.toggle('summer', summerMode);
        const btn = document.getElementById('summerToggleBtn');
        if(summerMode) {
            addCombatLog('🌞 Летнее обновление: пляжный режим активирован!');
            if(btn) btn.innerText = 'Выключить лето';
            // добавить несколько сезонных предметов в инвентарь
            addItem({ name: 'Мороженое', type: 'potion', value: 30, quantity: 2 });
            addItem({ name: 'Солнечный подсолнух', type: 'accessory', magBonus: 3, quantity: 1 });
            // обновить магазин, чтобы появилась Сфера лета
            setupShop(); renderShop();
        } else {
            addCombatLog('🌧️ Летнее обновление: пляжный режим выключен.');
            if(btn) btn.innerText = 'Включить лето';
        }
        updateUI(); draw();
    }
    
    function updateUI() {
        document.getElementById('hpStat').innerText = `${player.hp}/${player.maxHp}`;
        document.getElementById('mpStat').innerText = `${player.mp}/${player.maxMp}`;
        let atkVal = player.atk + (appleBuffRemaining>0 ? appleBuffAtkBonus : 0);
        document.getElementById('atkStat').innerHTML = `${atkVal}${appleBuffRemaining>0 ? ' +'+appleBuffAtkBonus : ''}`;
        document.getElementById('defStat').innerText = player.def;
        document.getElementById('magStat').innerText = player.mag;
        document.getElementById('lvlStat').innerText = player.level;
        let nextXp = player.level * 100;
        document.getElementById('xpStat').innerText = `${player.xp}/${nextXp}`;
        document.getElementById('goldStat').innerText = player.gold;
        document.getElementById('shardStat').innerText = memoryShards;
        // показать кнопку апгрейда, если достаточно осколков и ещё не в героической форме
        const upBtn = document.getElementById('upgradeHeroBtn'); if(upBtn) upBtn.style.display = (memoryShards >= 8 && !heroicForm) ? 'inline-block' : 'none';
        document.getElementById('weaponSlot').innerText = player.weapon ? player.weapon.name : "—";
        document.getElementById('armorSlot').innerText = player.armor ? player.armor.name : "—";
        document.getElementById('accessorySlot').innerText = player.accessory ? player.accessory.name : "—";
        document.getElementById('talismanSlot').innerText = player.talisman ? player.talisman.name : "—";
        document.getElementById('sphereSlot').innerText = player.sphere ? player.sphere.name : "—";
        document.getElementById('buffTimer').innerHTML = appleBuffRemaining > 0 ? `${Math.ceil(appleBuffRemaining/60)} сек` : "—";
        document.getElementById('gameLevelSpan').innerText = currentGameLevel;
        const cheatSpan = document.getElementById('cheatStatus');
        cheatSpan.innerText = cheatMode ? "✨ ЧИТЫ ВКЛ" : "🔒 ЧИТЫ ВЫКЛ";
        cheatSpan.style.background = cheatMode ? "#3a8c5a" : "#9e5a2a";
        const invDiv = document.getElementById('invList');
        invDiv.innerHTML = '';
        if(player.inventory.length===0) invDiv.innerHTML = '<div style="color:#aaa;">пусто</div>';
        player.inventory.forEach((item, idx) => {
            const div = document.createElement('div');
            div.className = `inv-item ${idx===selectedInvIndex ? 'selected' : ''}`;
            div.innerText = `${item.name} x${item.quantity}`;
            div.dataset.idx = idx;
            div.addEventListener('click', () => { selectedInvIndex = idx; updateUI(); });
            invDiv.appendChild(div);
        });
        const questDiv = document.getElementById('questLog');
        questDiv.innerHTML = '';
        if(!ufoActive && !tankActive) {
            activeQuests.forEach(qid => { if(questsDB[qid] && !questsDB[qid].completed) questDiv.innerHTML += `<div class="quest-item">📌 ${questsDB[qid].name}<br><span style="font-size:10px;">${questsDB[qid].desc}</span></div>`; });
            if(activeQuests.length===0 && currentGameLevel<5) questDiv.innerHTML = '<div style="color:#ffaa66;">✨ Найдите портал (10,3) для перехода!</div>';
            else if(activeQuests.length===0 && currentGameLevel===5) questDiv.innerHTML = '<div style="color:#ffaa66;">🏆 Вы спасли Этерию!</div>';
        } else if(ufoActive) {
            questDiv.innerHTML = '<div style="color:#88ff88;">👽 Абордаж НЛО! Убейте 3 пришельцев (включая главного).</div>';
        } else if(tankActive) {
            questDiv.innerHTML = '<div style="color:#ffb86c;">🚧 Промышленная революция! Убейте 5 солдат и главаря.</div>';
        }
    }
    
    function applyEquipmentBonuses() {
        let baseAtk = 28, baseDef = 12, baseMag = 20;
        if(player.weapon) baseAtk += player.weapon.atkBonus || 0;
        if(player.armor) baseDef += player.armor.defBonus || 0;
        if(player.accessory) baseMag += player.accessory.magBonus || 0;
        if(player.sphere) {
            baseDef += player.sphere.defBonus || 0;
        }
        let hpMultiplier = 1;
        if(player.talisman && player.talisman.name === "Талисман раздора") hpMultiplier = 0.8;
        if(player.sphere && player.sphere.hpBonus) hpMultiplier *= 1 + player.sphere.hpBonus;
        player.maxHp = Math.floor(100 * hpMultiplier);
        if(player.hp > player.maxHp) player.hp = player.maxHp;
        let atkMultiplier = 1;
        if(player.talisman && player.talisman.name === "Талисман раздора") atkMultiplier = 1.3;
        player.atk = Math.floor(baseAtk * atkMultiplier);
        player.def = baseDef;
        player.mag = baseMag;
        updateUI();
    }
    
    function addItem(item) {
        let existing = player.inventory.find(i => i.name === item.name && i.type === item.type);
        if(existing) existing.quantity += item.quantity;
        else player.inventory.push({ ...item });
        updateUI();
    }
    
    function removeItem(itemName, quantity = 1) {
        let idx = player.inventory.findIndex(i => i.name === itemName);
        if(idx !== -1) {
            player.inventory[idx].quantity -= quantity;
            if(player.inventory[idx].quantity <= 0) player.inventory.splice(idx, 1);
            updateUI();
            return true;
        }
        return false;
    }
    
    function useAppleBuff() {
        if(appleBuffRemaining > 0) { addCombatLog("Уже действует бафф яблока!"); return; }
        appleBuffRemaining = 60 * 60;
        appleBuffAtkBonus = 10;
        addCombatLog("🍎 Яблоко НЛО! +15 HP, +10 к атаке на минуту.");
        player.hp = Math.min(player.maxHp, player.hp + 15);
        updateUI();
    }
    
    function equipItem() {
        if(selectedInvIndex < 0 || selectedInvIndex >= player.inventory.length) return;
        let item = player.inventory[selectedInvIndex];
        if(item.type === 'weapon') { if(player.weapon) player.inventory.push(player.weapon); player.weapon = { ...item }; item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); addCombatLog(`Экипировано ${item.name}`); }
        else if(item.type === 'armor') { if(player.armor) player.inventory.push(player.armor); player.armor = { ...item }; item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); addCombatLog(`Надета ${item.name}`); }
        else if(item.type === 'accessory') { if(player.accessory) player.inventory.push(player.accessory); player.accessory = { ...item }; item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); addCombatLog(`Надет ${item.name}`); }
        else if(item.type === 'talisman') { if(player.talisman) player.inventory.push(player.talisman); player.talisman = { ...item }; item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); addCombatLog(`Экипирован талисман ${item.name}`); }
        else if(item.type === 'sphere') {
            if(player.sphere) player.inventory.push(player.sphere);
            player.sphere = { ...item };
            // при экипировке сферы даём водяной пистолет
            previousWeaponBeforeSphere = player.weapon ? { ...player.weapon } : null;
            if(player.weapon && player.weapon.type !== 'watergun') addItem(player.weapon);
            player.weapon = { name: 'Водяной пистолет', type: 'watergun', dmg: 67 };
            item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1);
            addCombatLog(`✨ Экипирована ${item.name} — вы получили Водяной пистолет!`);
            // спавним 8 мишеней для события
            spawnTargets(8);
        }
        else { addCombatLog("Этот предмет нельзя экипировать."); return; }
        selectedInvIndex = -1;
        applyEquipmentBonuses();
        updateUI(); draw();
    }
    
    function unequipItem(slot) {
        let item = null;
        if(slot === 'weapon' && player.weapon) { item = player.weapon; player.weapon = null; }
        else if(slot === 'armor' && player.armor) { item = player.armor; player.armor = null; }
        else if(slot === 'accessory' && player.accessory) { item = player.accessory; player.accessory = null; }
        else if(slot === 'talisman' && player.talisman) { item = player.talisman; player.talisman = null; }
        else if(slot === 'sphere' && player.sphere) { item = player.sphere; player.sphere = null; // вернуть/удалить водяной пистолет
            if(player.weapon && player.weapon.type==='watergun') {
                player.weapon = previousWeaponBeforeSphere ? previousWeaponBeforeSphere : null;
                previousWeaponBeforeSphere = null;
            }
        }
        if(item) { addItem({ ...item, quantity: 1 }); addCombatLog(`Снято ${item.name}`); applyEquipmentBonuses(); updateUI(); draw(); }
    }
    
    function useItem() {
        if(selectedInvIndex < 0 || selectedInvIndex >= player.inventory.length) return;
        let item = player.inventory[selectedInvIndex];
        if(item.type === 'potion') { let heal = item.value; player.hp = Math.min(player.maxHp, player.hp + heal); addCombatLog(`+${heal} HP`); item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); selectedInvIndex=-1; updateUI(); draw(); }
        else if(item.type === 'mana') { let mana = item.value; player.mp = Math.min(player.maxMp, player.mp + mana); addCombatLog(`+${mana} маны`); item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); selectedInvIndex=-1; updateUI(); draw(); }
        else if(item.name === "Яблоко НЛО") { useAppleBuff(); item.quantity--; if(item.quantity<=0) player.inventory.splice(selectedInvIndex,1); selectedInvIndex=-1; updateUI(); draw(); }
        else addCombatLog("Нельзя использовать.");
    }
    
    function tryReviveOnDeath() {
        let dionysus = player.inventory.find(i => i.name === "Талисман Диониса");
        if(dionysus) {
            dionysus.quantity--;
            if(dionysus.quantity <= 0) player.inventory = player.inventory.filter(i => i.name !== "Талисман Диониса");
            player.hp = 1;
            addCombatLog("✨ Талисман Диониса спас вас от смерти! Вы остались с 1 HP.");
            updateUI(); draw();
            return true;
        }
        if(player.talisman && player.talisman.name === "Талисман раздора") {
            player.talisman = null;
            addCombatLog("💔 Талисман раздора разрушился, но вы выжили!");
            applyEquipmentBonuses();
            player.hp = 1;
            updateUI(); draw();
            return true;
        }
        return false;
    }
    
    function startBattle(enemy) {
        let multiplier = 0.6 + (currentDifficulty-1)*0.1;
        let scaled = { 
            ...enemy, 
            hp: Math.floor(enemy.hp * multiplier), 
            maxHp: Math.floor(enemy.maxHp * multiplier), 
            atk: Math.floor(enemy.atk * multiplier), 
            def: Math.floor(enemy.def * multiplier), 
            xp: enemy.xp, 
            gold: enemy.gold, 
            drop: enemy.drop 
        };
        currentEnemy = scaled;
        currentEnemyReference = enemy;
        gameState = "battle";
        battleTurn = "player";
        addCombatLog(`⚔️ Бой с ${currentEnemy.name}`);
        draw();
    }
    
    function playerAttack() {
        let bonus = (player.sphere && player.sphere.electric) ? 50 : 0;
        // если у нас водяной пистолет — фиксированный урон
        let dmg;
        if(player.weapon && player.weapon.type === 'watergun') {
            // если цель требует водяное оружие — норм; если нет — всё равно наносим
            dmg = player.weapon.dmg;
        } else {
            dmg = Math.max(5, Math.floor(Math.random() * (player.atk - 5) + player.atk) - Math.floor(currentEnemy.def * 0.5));
        }
        if(appleBuffRemaining>0) dmg += appleBuffAtkBonus;
        dmg += bonus;
        // если цель — Мишень и у игрока нет водяного пистолета, почти не наносим урон
        if(currentEnemy && currentEnemy.type === 'target' && !(player.weapon && player.weapon.type === 'watergun')) {
            dmg = 1; // бесполезный удар
            addCombatLog('🎯 Мишени устойчивы — нужен Водяной пистолет!');
        }
        currentEnemy.hp -= dmg;
        addCombatLog(`Вы нанесли ${dmg} урона${bonus? ' +50 электричества' : ''}`);
        if(currentEnemy.hp <= 0) { victory(); return; }
        battleTurn = "enemy";
        setTimeout(enemyTurn, 500);
        draw();
    }
    
    function playerCastSpell(spell) {
        let cost = 15; if(spell==="Исцеление") cost=12; if(spell==="Ледяная стрела") cost=14;
        if(!cheatMode && player.mp < cost) { addCombatLog("Недостаточно маны!"); return; }
        if(spell === "Огненный шар") { let dmg = Math.floor(player.mag * 1.5 + Math.random() * 12); currentEnemy.hp -= dmg; if(!cheatMode) player.mp -= cost; addCombatLog(`🔥 Огненный шар! Урон ${dmg}`); if(currentEnemy.hp<=0) victory(); else { battleTurn="enemy"; setTimeout(enemyTurn,500); } }
        else if(spell === "Исцеление") { let heal = Math.floor(player.mag * 1.2 + 15); player.hp = Math.min(player.maxHp, player.hp + heal); if(!cheatMode) player.mp -= cost; addCombatLog(`💚 Исцеление +${heal} HP`); battleTurn="enemy"; setTimeout(enemyTurn,500); }
        else if(spell === 'Маг лета' && player.isHeroic) { // героическая способность
            if(!currentEnemy) { addCombatLog('Нет цели для Маг лета'); return; }
            let dmg = 60;
            currentEnemy.hp -= dmg;
            addCombatLog(`🌬️ Маг лета — ${dmg} урона!`);
            if(currentEnemy.hp <= 0) { victory(); return; }
            battleTurn = 'enemy'; setTimeout(enemyTurn,500);
        }
        else if(spell === "Ледяная стрела" && player.learnedSpells.includes("Ледяная стрела")) { let dmg = Math.floor(player.mag * 1.3 + Math.random() * 10); currentEnemy.hp -= dmg; if(!cheatMode) player.mp -= cost; addCombatLog(`❄️ Ледяная стрела! Урон ${dmg}`); if(currentEnemy.hp<=0) victory(); else { battleTurn="enemy"; setTimeout(enemyTurn,500); } }
        updateUI(); draw();
    }
    
    function enemyTurn() {
        if(cheatMode) { addCombatLog("Чит-режим: неуязвим"); battleTurn="player"; draw(); return; }
        let dmg = Math.max(3, currentEnemy.atk - Math.floor(player.def * 0.4) + Math.floor(Math.random() * 8));
        player.hp -= dmg;
        addCombatLog(`${currentEnemy.name} атакует! -${dmg} HP`);
        if(player.hp <= 0) {
            if(tryReviveOnDeath()) { battleTurn="player"; updateUI(); draw(); return; }
            else { addCombatLog("💀 Вы погибли... Игра окончена."); gameState = "gameover"; draw(); return; }
        }
        battleTurn = "player";
        updateUI(); draw();
    }
    
    function victory() {
        addCombatLog(`🏆 Победа! +${currentEnemy.xp} опыта, +${currentEnemy.gold} золота.`);
        addXP(currentEnemy.xp);
        player.gold += currentEnemy.gold;
        if(Math.random() < 0.25) addItem({ name:"Зелье лечения", type:"potion", value:40, quantity:1 });
        if(ufoActive && currentEnemy.drop) { addItem(currentEnemy.drop); addCombatLog(`📦 Вы получили: ${currentEnemy.drop.name}`); }
        if(tankActive && currentEnemy.drop) { addItem(currentEnemy.drop); addCombatLog(`📦 Вы получили: ${currentEnemy.drop.name}`); }
        // Особая обработка для Мишеней (target)
        if(currentEnemy && currentEnemy.type === 'target') {
            memoryShards++;
            addCombatLog(`🔷 Вы получили Осколок Лета! Всего: ${memoryShards}`);
            // удалить мишень из списка врагов
            enemies = enemies.filter(e => !(e.name === currentEnemy.name && e.x === currentEnemy.x && e.type === 'target'));
            // показать кнопку апгрейда при достижении 8
            if(memoryShards >= 8 && !heroicForm) document.getElementById('upgradeHeroBtn').style.display = 'inline-block';
        }
        if(ufoActive) {
            if(currentEnemyReference) ufoEnemies = ufoEnemies.filter(e => e !== currentEnemyReference);
            if(ufoEnemies.length === 0) { addCombatLog("🌀 Все пришельцы повержены! Появился портал возврата."); ufoPortal = { x: 10, y: 7, active: true }; draw(); }
        } else if(tankActive) {
            if(currentEnemyReference) {
                tankEnemies = tankEnemies.filter(e => e !== currentEnemyReference);
                enemies = enemies.filter(e => !(e.name === currentEnemy.name && e.x === currentEnemy.x));
            }
            if(tankEnemies.length === 0) { addCombatLog("🚧 Все солдаты повержены! Появился портал назад в Этерию."); tankPortal = { x: 10, y: 12, active: true }; draw(); }
        } else {
            enemies = enemies.filter(e => !(e.name === currentEnemy.name && e.x === currentEnemy.x));
            if(currentEnemy.questDrop) completeQuest(currentEnemy.questDrop);
        }
        gameState = "explore";
        checkLevelCompletion();
        updateUI(); draw();
    }
    
    function runFromBattle() { addCombatLog("Убежали."); gameState = "explore"; draw(); }
    
    function addXP(amount) {
        player.xp += amount;
        let needed = player.level * 100;
        while(player.xp >= needed) {
            player.level++;
            player.xp -= needed;
            player.maxHp += 20; player.hp = player.maxHp;
            player.maxMp += 15; player.mp = player.maxMp;
            player.atk += 4; player.def += 2; player.mag += 3;
            addCombatLog(`🎉 УРОВЕНЬ ${player.level}!`);
            needed = player.level * 100;
        }
        updateUI();
    }
    
    // ---------- НЛО: 2 обычных + 1 главный пришелец ----------
    function generateUFOMap() {
        let ufoMap = Array(MAP_H).fill().map(() => Array(MAP_W).fill(0));
        for(let i=0;i<MAP_H;i++) {
            for(let j=0;j<MAP_W;j++) {
                if(i===0 || i===MAP_H-1 || j===0 || j===MAP_W-1) ufoMap[i][j]=1;
            }
        }
        for(let i=3;i<12;i++) {
            for(let j=3;j<17;j++) {
                if(Math.random()<0.08) ufoMap[i][j]=1;
            }
        }
        // Позиции: два обычных слева и справа от центра, главный в центре сверху
        let mobPositions = [
            { x:8, y:7, name:"Пришелец-воин", hp:80, atk:30, def:10, xp:120, gold:80, icon:"👽", drop:null },
            { x:12, y:7, name:"Пришелец-воин", hp:80, atk:30, def:10, xp:120, gold:80, icon:"👽", drop:null },
            { x:10, y:5, name:"Главный пришелец", hp:180, atk:45, def:18, xp:350, gold:250, icon:"👾", drop:{ name:"Кристалл босса", type:"material", quantity:1 } }
        ];
        let alienDrops = [
            { name:"Пистолет инопланетянина", type:"weapon", atkBonus:15, quantity:1 },
            { name:"Талисман раздора", type:"talisman", hpPenalty:0.2, dmgBonus:0.3, quantity:1 },
            { name:"Сфера Электра", type:"sphere", defBonus:5, electric:true, quantity:1 },
            { name:"Яблоко НЛО", type:"food", quantity:1 },
            { name:"Талисман Диониса", type:"talisman_dionysus", quantity:1 }
        ];
        let ufoMobs = [];
        for(let i=0;i<mobPositions.length;i++) {
            let m = mobPositions[i];
            let drop = m.drop;
            if(!drop && Math.random() < 0.5) {
                drop = { ...alienDrops[Math.floor(Math.random()*alienDrops.length)], quantity:1 };
            }
            ufoMobs.push({
                x: m.x, y: m.y,
                name: m.name,
                hp: m.hp, maxHp: m.hp,
                atk: m.atk, def: m.def,
                xp: m.xp, gold: m.gold,
                icon: m.icon,
                drop: drop
            });
        }
        let ufoTrader = { x:2, y:2, name:"Торговец НЛО", text:"У меня есть редкие товары для тех, кто выжил!", type:"shop", portrait:"🛸" };
        return { map: ufoMap, enemies: ufoMobs, npc: ufoTrader };
    }
    
    function generateTankMap() {
        let tankMap = Array(MAP_H).fill().map(() => Array(MAP_W).fill(0));
        for(let i=0;i<MAP_H;i++) {
            for(let j=0;j<MAP_W;j++) {
                if(i===0 || i===MAP_H-1 || j===0 || j===MAP_W-1) tankMap[i][j]=1;
            }
        }
        for(let y=3;y<12;y++) {
            for(let x=4;x<16;x++) {
                if((x+y)%5===0) tankMap[y][x]=3;
                else if((x+y)%7===0) tankMap[y][x]=1;
            }
        }
        tankMap[10][8] = 0;
        tankMap[10][9] = 0;
        tankMap[10][10] = 0;
        tankMap[10][11] = 0;
        tankMap[10][12] = 0;
        let tankPositions = [
            { x:7, y:5, name:"Солдат Революции", hp:60, atk:18, def:5, xp:80, gold:40, icon:"🪖", drop:null },
            { x:12, y:5, name:"Солдат Революции", hp:60, atk:18, def:5, xp:80, gold:40, icon:"🪖", drop:null },
            { x:7, y:9, name:"Солдат Революции", hp:60, atk:18, def:5, xp:80, gold:40, icon:"🪖", drop:null },
            { x:12, y:9, name:"Солдат Революции", hp:60, atk:18, def:5, xp:80, gold:40, icon:"🪖", drop:null },
            { x:9, y:7, name:"Солдат Революции", hp:70, atk:20, def:6, xp:90, gold:50, icon:"🪖", drop:null },
            { x:10, y:6, name:"Главарь революции", hp:220, atk:35, def:15, xp:320, gold:180, icon:"🎩", drop:{ name:"Сфера танка", type:"sphere", hpBonus:0.05, quantity:1 } }
        ];
        tankPositions.forEach(m => { tankMap[m.y][m.x] = 0; });
        let tankMobs = tankPositions.map(m => ({
            x: m.x, y: m.y,
            name: m.name,
            hp: m.hp, maxHp: m.hp,
            atk: m.atk, def: m.def,
            xp: m.xp, gold: m.gold,
            icon: m.icon,
            drop: m.drop
        }));
        return { map: tankMap, enemies: tankMobs, npc: null };
    }
    
    // ---------- ГЕНЕРАЦИЯ МИРА (основная) ----------
    function generateWorld(level) {
        map = Array(MAP_H).fill().map(() => Array(MAP_W).fill(0));
        for(let i=0;i<MAP_W;i++) { map[0][i]=1; map[MAP_H-1][i]=1; }
        for(let i=0;i<MAP_H;i++) { map[i][0]=1; map[i][MAP_W-1]=1; }
        for(let i=0;i<4;i++) map[5][13+i]=2;
        map[6][12]=2; map[4][14]=2;
        for(let i=0;i<5;i++) map[3][5+i]=3;
        map[4][6]=3; map[2][7]=3;
        map[7][3]=6; map[12][17]=6;
        map[13][5]=5;
        for(let i=0;i<3;i++) map[1][10+i]=7;
        map[8][5]=4; map[8][14]=4; map[12][9]=4;
        map[10][3] = 8;
        map[3][4] = TILE.TANK;
        if(level >= 5) {
            map[2][2] = TILE.MEMORIAL;
            map[2][17] = TILE.MEMORIAL;
            map[3][2] = TILE.MEMORIAL;
            map[3][17] = TILE.MEMORIAL;
        }
        npcs = [
            { x:4, y:10, name:"Ирина", text:"Алтари хранят ключ...", portrait:"👩" },
            { x:15, y:3, name:"Даллас", text:"Срази голема!", portrait:"🗡️" },
            { x:2, y:4, name:"Вивиан", text:"Принеси 3 кристалла маны", type:"quest_giver", questId:"mana_crystals", portrait:"🔮" },
            { x:6, y:11, name:"Хранитель Памяти", text:"Поля Отголосков зовут...", type:"memory_keeper", portrait:"🕯️" },
            { x:1, y:12, name:"Торговец", text:"Есть товары", type:"shop", portrait:"🏪" }
        ];
        let baseEnemies = [
            { x:13, y:8, name:"Лесной тролль", hp:70, atk:20, def:5, xp:45, gold:30, icon:"🌳", questDrop:"golem_defeat" },
            { x:5, y:5, name:"Огненный дух", hp:50, atk:25, def:3, xp:40, gold:25, icon:"🔥" },
            { x:11, y:5, name:"Каменный голем", hp:100, atk:18, def:12, xp:70, gold:50, icon:"🗿", questDrop:"golem_defeat" },
            { x:14, y:6, name:"Паук-охотник", hp:45, atk:22, def:4, xp:35, gold:20, icon:"🕷️" },
            { x:8, y:2, name:"Королева пауков", hp:130, atk:28, def:8, xp:120, gold:90, icon:"🕸️", questDrop:"spider_queen" }
        ];
        let levelMult = 0.7 + level*0.2;
        enemies = baseEnemies.map(e => ({ ...e, hp: Math.floor(e.hp*levelMult), maxHp: Math.floor(e.hp*levelMult), atk: Math.floor(e.atk*levelMult), def: Math.floor(e.def*levelMult) }));
        puzzles = [
            { x:8, y:5, type:"altar", order:1, activated:false },
            { x:8, y:14, type:"altar", order:2, activated:false },
            { x:12, y:9, type:"altar", order:3, activated:false }
        ];
        chests = [
            { x:7, y:12, opened:false, item:{ name:"Зелье лечения", type:"potion", value:40, quantity:1 } },
            { x:16, y:10, opened:false, item:{ name:"Кристалл маны", type:"mana", value:30, quantity:1 } },
            { x:3, y:3, opened:false, item:{ name:"Кристалл маны", type:"mana", value:30, quantity:1 } },
            { x:17, y:13, opened:false, item:{ name:"Стальной меч", type:"weapon", atkBonus:8, quantity:1 } }
        ];
        resources = [
            { x:10, y:10, type:"flower", name:"Цветок лотоса", value:5, collected:false },
            { x:12, y:12, type:"ore", name:"Кусок руды", value:10, collected:false },
            { x:5, y:12, type:"herb", name:"Целебная трава", value:8, collected:false }
        ];
    }
    
    function initPlayer() {
        player = {
            x:10, y:7, hp:100, maxHp:100, mp:50, maxMp:50, atk:28, def:12, mag:20,
            level:1, xp:0, gold:50,
            inventory:[{ name:"Зелье лечения", type:"potion", value:40, quantity:2 },{ name:"Кристалл маны", type:"mana", value:30, quantity:1 }],
            weapon:null, armor:null, accessory:null, talisman:null, sphere:null,
            learnedSpells:["Огненный шар","Исцеление"]
        };
        applyEquipmentBonuses();
    }
    
    function completeQuest(qid) {
        if(questsDB[qid].completed) return;
        questsDB[qid].completed = true;
        let r = questsDB[qid].reward;
        addXP(r.xp);
        if(r.gold) player.gold += r.gold;
        if(r.item) addItem({ name:r.item, type:"key", quantity:1 });
        if(r.spell && !player.learnedSpells.includes(r.spell)) player.learnedSpells.push(r.spell);
        addCombatLog(`Квест выполнен: ${questsDB[qid].name}`);
        activeQuests = activeQuests.filter(id => id !== qid);
        checkLevelCompletion();
        updateUI();
    }
    
    function checkLevelCompletion() {
        if(activeQuests.length===0 && !levelCompleted && currentGameLevel<5) {
            levelCompleted = true;
            portal = { x:10, y:3, active:true };
            addCombatLog(`✨ Этап ${currentGameLevel} пройден! Найдите портал (10,3) для перехода.`);
            draw();
        }
    }
    
    function goToNextLevel() {
        if(!levelCompleted || currentGameLevel>=5) return;
        currentGameLevel++;
        levelCompleted = false;
        for(let q in questsDB) questsDB[q].completed = false;
        activeQuests = ["altar_riddle","golem_defeat","mana_crystals","spider_queen"];
        altarOrder = [];
        generateWorld(currentGameLevel);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        player.x = 10; player.y = 7;
        addCombatLog(`🌟 Вы перешли на этап ${currentGameLevel}!`);
        updateUI(); draw();
    }
    
    let altarOrder = [];
    function handleAltar(altar) {
        if(altar.activated) return;
        altarOrder.push(altar.order);
        if(altarOrder.length===1 && altar.order!==1) { resetAltars(); addCombatLog("❌ Неправильный порядок! Алтари сброшены."); return; }
        if(altarOrder.length===2 && altar.order!==2) { resetAltars(); addCombatLog("❌ Неправильный порядок! Алтари сброшены."); return; }
        if(altarOrder.length===3 && altar.order!==3) { resetAltars(); addCombatLog("❌ Неправильный порядок! Алтари сброшены."); return; }
        altar.activated = true;
        map[altar.y][altar.x] = TILE.GRASS;
        if(altarOrder.length===3 && altar.order===3) {
            puzzles.forEach(p => p.activated = true);
            altarOrder = [];
            addCombatLog("✨ Все алтари активированы! Вы получили Ключ Этерии.");
            addItem({ name:"Ключ Этерии", type:"key", quantity:1 });
            completeQuest("altar_riddle");
            draw();
            return;
        }
        addCombatLog(`Алтарь ${altar.order} активирован.`);
        draw();
    }
    
    function resetAltars() { 
        puzzles.forEach(p => {
            p.activated = false;
            map[p.y][p.x] = TILE.ALTAR;
        }); 
        altarOrder=[]; 
        draw(); 
    }
    
    function openChest(chest) { chest.opened=true; addItem(chest.item); addCombatLog(`Нашли ${chest.item.name}`); draw(); }
    
    function collectResource(res) { if(res.collected) return; res.collected=true; player.gold+=res.value; addCombatLog(`Собрали ${res.name}+${res.value} золота`); updateUI(); draw(); }
    
    function interact() {
        if(gameState !== "explore") return;
        let npc = npcs.find(n => n.x === player.x && n.y === player.y);
        if(npc) { 
            if(npc.questId === "mana_crystals") {
                let crystals = player.inventory.find(i => i.name === "Кристалл маны")?.quantity || 0;
                if(crystals >= 3) {
                    removeItem("Кристалл маны", 3);
                    completeQuest("mana_crystals");
                    addCombatLog("Вы отдали кристаллы маны Вивиан и получили награду!");
                    updateUI();
                } else {
                    addCombatLog("У вас недостаточно кристаллов маны (нужно 3).");
                }
                draw();
                return;
            }
            dialogueNPC = npc; gameState = "dialogue"; draw(); return; 
        }
        let enemy = null;
        if(tankActive) enemy = tankEnemies.find(e => e.x === player.x && e.y === player.y);
        else enemy = (ufoActive ? ufoEnemies : enemies).find(e => e.x === player.x && e.y === player.y);
        if(enemy) { startBattle(enemy); return; }
        let resource = resources.find(r => r.x === player.x && r.y === player.y && !r.collected);
        if(resource) { collectResource(resource); return; }
        let puzzle = puzzles.find(p => p.x === player.x && p.y === player.y && p.type === "altar");
        if(puzzle) { handleAltar(puzzle); return; }
        let chest = chests.find(c => c.x === player.x && c.y === player.y && !c.opened);
        if(chest) { openChest(chest); return; }
        if(!tankActive && map[player.y][player.x] === TILE.TANK) { enterTank(); return; }
        if(tankActive && tankPortal && tankPortal.active && player.x === tankPortal.x && player.y === tankPortal.y) { exitTank(); return; }
        if(!ufoActive && map[player.y][player.x] === 8) { enterUFO(); return; }
        if(ufoActive && ufoPortal && ufoPortal.active && player.x === ufoPortal.x && player.y === ufoPortal.y) { exitUFO(); return; }
        addCombatLog("Ничего интересного.");
    }
    
    function enterUFO() {
        if(ufoActive) return;
        savedWorld = {
            map: map.map(r=>[...r]), npcs: JSON.parse(JSON.stringify(npcs)),
            enemies: JSON.parse(JSON.stringify(enemies)), puzzles: JSON.parse(JSON.stringify(puzzles)),
            chests: JSON.parse(JSON.stringify(chests)), resources: JSON.parse(JSON.stringify(resources)),
            portal: portal ? { ...portal } : null,
            playerPos: { x: player.x, y: player.y }
        };
        let ufoData = generateUFOMap();
        map = ufoData.map;
        enemies = ufoData.enemies;
        npcs = [ufoData.npc];
        puzzles = []; chests = []; resources = [];
        portal = null;
        ufoEnemies = ufoData.enemies;
        ufoPortal = null;
        player.x = 10; player.y = 7;
        ufoActive = true;
        addCombatLog("🛸 Вы активировали НЛО! Теперь вы на борту. Убейте 2 воинов и главного пришельца.");
        gameState = "explore";
        draw(); updateUI();
    }
    
    function exitUFO() {
        if(!ufoActive || !savedWorld) return;
        map = savedWorld.map;
        npcs = savedWorld.npcs;
        enemies = savedWorld.enemies;
        puzzles = savedWorld.puzzles;
        chests = savedWorld.chests;
        resources = savedWorld.resources;
        portal = savedWorld.portal;
        player.x = savedWorld.playerPos.x;
        player.y = savedWorld.playerPos.y;
        ufoActive = false;
        ufoEnemies = [];
        ufoPortal = null;
        addCombatLog("🛸 Вы вернулись в Этерию.");
        draw(); updateUI();
    }
    
    function enterTank() {
        if(tankActive) return;
        savedWorld = {
            map: map.map(r=>[...r]), npcs: JSON.parse(JSON.stringify(npcs)),
            enemies: JSON.parse(JSON.stringify(enemies)), puzzles: JSON.parse(JSON.stringify(puzzles)),
            chests: JSON.parse(JSON.stringify(chests)), resources: JSON.parse(JSON.stringify(resources)),
            portal: portal ? { ...portal } : null,
            playerPos: { x: player.x, y: player.y }
        };
        let tankData = generateTankMap();
        map = tankData.map;
        enemies = tankData.enemies;
        npcs = tankData.npc ? [tankData.npc] : [];
        puzzles = []; chests = []; resources = [];
        portal = null;
        tankEnemies = tankData.enemies;
        tankPortal = null;
        player.x = 10; player.y = 7;
        tankActive = true;
        addCombatLog("🚧 Вы сели в танк и попали в Промышленную Революцию! Убейте 5 солдат и главаря.");
        gameState = "explore";
        draw(); updateUI();
    }
    
    function exitTank() {
        if(!tankActive || !savedWorld) return;
        map = savedWorld.map;
        npcs = savedWorld.npcs;
        enemies = savedWorld.enemies;
        puzzles = savedWorld.puzzles;
        chests = savedWorld.chests;
        resources = savedWorld.resources;
        portal = savedWorld.portal;
        player.x = savedWorld.playerPos.x;
        player.y = savedWorld.playerPos.y;
        tankActive = false;
        tankEnemies = [];
        tankPortal = null;
        addCombatLog("🚧 Вы вернулись из Промышленной Революции.");
        draw(); updateUI();
    }
    
    function tryMove(dx,dy) {
        if(gameState!=="explore") return;
        let nx=player.x+dx, ny=player.y+dy;
        if(nx<0||nx>=MAP_W||ny<0||ny>=MAP_H) return;
        if(!cheatMode) {
            let tile=map[ny][nx];
            if(tile===1||tile===2||tile===3) { addCombatLog("Путь преграждён"); return; }
        }
        player.x=nx; player.y=ny; draw();
    }
    
    function setupShop() {
        shopInventory = [
            { name:"Зелье лечения", type:"potion", value:40, price:20, quantity:99 },
            { name:"Кристалл маны", type:"mana", value:30, price:25, quantity:99 },
            { name:"Стальной меч", type:"weapon", atkBonus:8, price:150, quantity:1 },
            { name:"Кожаный доспех", type:"armor", defBonus:6, price:120, quantity:1 },
            { name:"Амулет мудрости", type:"accessory", magBonus:5, price:100, quantity:1 }
        ];
        // сезонная Сфера лета появляется в магазине только в летнем режиме
        if(summerMode) {
            shopInventory.push({ name: "Сфера лета", type: 'sphere', defBonus: 2, price: 500, quantity: 1 });
        }
        if(ufoActive) {
            shopInventory.push({ name:"Талисман Диониса", type:"talisman_dionysus", price:500, quantity:3 });
            shopInventory.push({ name:"Яблоко НЛО", type:"food", price:200, quantity:5 });
        }
        renderShop();
    }
    
    function renderShop() {
        const shopDiv = document.getElementById('shopItems');
        shopDiv.innerHTML = '';
        shopInventory.forEach((item,idx)=>{
            let div = document.createElement('div');
            div.className = `inv-item ${idx===selectedShopIndex?'selected':''}`;
            div.innerText = `${item.name} - ${item.price} золота`;
            div.dataset.idx = idx;
            div.addEventListener('click',()=>{ selectedShopIndex=idx; renderShop(); });
            shopDiv.appendChild(div);
        });
    }
    
    function buyItem() {
        if(selectedShopIndex<0) return;
        let item = shopInventory[selectedShopIndex];
        if(player.gold >= item.price) {
            player.gold -= item.price;
            if(item.type === "talisman_dionysus") addItem({ name:"Талисман Диониса", type:"talisman_dionysus", quantity:1 });
            else if(item.name === "Яблоко НЛО") addItem({ name:"Яблоко НЛО", type:"food", quantity:1 });
            else if(item.type === 'sphere') addItem({ name: item.name, type: 'sphere', defBonus: item.defBonus, quantity:1 });
            else addItem({ name:item.name, type:item.type, value:item.value, atkBonus:item.atkBonus, defBonus:item.defBonus, magBonus:item.magBonus, quantity:1 });
            addCombatLog(`Купили ${item.name}`);
            updateUI(); renderShop();
        } else addCombatLog("Недостаточно золота!");
    }
    
    function setupCraft() {
        craftRecipes = [{ name:"Большое зелье лечения", result:{ name:"Большое зелье лечения", type:"potion", value:80, quantity:1 }, ingredients:[{ name:"Зелье лечения", qty:2 }] }];
        renderCraft();
    }
    
    function renderCraft() {
        const craftDiv = document.getElementById('craftRecipes');
        craftDiv.innerHTML = '';
        craftRecipes.forEach((recipe,idx)=>{
            let div = document.createElement('div');
            div.className = 'inv-item';
            div.innerText = `${recipe.name} (треб: ${recipe.ingredients.map(i=>`${i.name} x${i.qty}`).join(', ')})`;
            div.dataset.idx = idx;
            div.addEventListener('click',()=>{ selectedCraftIndex=idx; renderCraft(); });
            craftDiv.appendChild(div);
        });
    }
    
    function craftItem() {
        if(selectedCraftIndex<0) return;
        let recipe = craftRecipes[selectedCraftIndex];
        let can = true;
        for(let ing of recipe.ingredients) if((player.inventory.find(i=>i.name===ing.name)?.quantity||0) < ing.qty) can=false;
        if(can) {
            for(let ing of recipe.ingredients) removeItem(ing.name, ing.qty);
            addItem(recipe.result);
            addCombatLog(`Создали ${recipe.result.name}`);
            updateUI();
        } else addCombatLog("Не хватает материалов!");
    }
    
    function draw() {
        ctx.clearRect(0,0,800,600);
        if(ufoActive) {
            ctx.fillStyle = "#7c9eb3";
            ctx.fillRect(0,0,800,600);
            for(let y=0;y<MAP_H;y++) for(let x=0;x<MAP_W;x++) {
                if(map[y][x]===1) {
                    ctx.fillStyle = "#4a6a7a";
                    ctx.fillRect(x*40, y*40, 39, 39);
                } else if(map[y][x]===0) {
                    ctx.fillStyle = "#9bbfcf";
                    ctx.fillRect(x*40, y*40, 39, 39);
                }
            }
        } else if(tankActive) {
            for(let y=0;y<MAP_H;y++) {
                for(let x=0;x<MAP_W;x++) {
                    const px = x*40, py = y*40;
                    let tile = map[y][x];
                    if(tile===1) {
                        ctx.fillStyle = "#3f4a57";
                        ctx.fillRect(px, py, 39, 39);
                        ctx.fillStyle = "#2a3139";
                        ctx.fillRect(px+4, py+4, 31, 31);
                        ctx.fillStyle = "rgba(255,255,255,0.08)";
                        ctx.fillRect(px+6, py+6, 4, 4);
                        ctx.fillRect(px+28, py+6, 4, 4);
                        ctx.fillRect(px+6, py+28, 4, 4);
                        ctx.fillRect(px+28, py+28, 4, 4);
                    } else if(tile===3) {
                        ctx.fillStyle = "#6d5b3d";
                        ctx.fillRect(px, py, 39, 39);
                        ctx.fillStyle = "#5a4b36";
                        ctx.fillRect(px+6, py+6, 28, 28);
                        ctx.fillStyle = "#8c7a57";
                        ctx.fillRect(px+10, py+10, 4, 4);
                        ctx.fillRect(px+24, py+10, 4, 4);
                        ctx.fillRect(px+10, py+24, 4, 4);
                        ctx.fillRect(px+24, py+24, 4, 4);
                    } else {
                        ctx.fillStyle = "#5a5f66";
                        ctx.fillRect(px, py, 39, 39);
                        ctx.fillStyle = "#4b5158";
                        ctx.fillRect(px+8, py+8, 24, 24);
                        ctx.strokeStyle = "rgba(255,255,255,0.08)";
                        ctx.lineWidth = 2;
                        ctx.strokeRect(px+10, py+10, 20, 20);
                        ctx.fillStyle = "rgba(255,255,255,0.1)";
                        ctx.fillRect(px+16, py+16, 8, 8);
                    }
                }
            }
        } else {
            for(let y=0;y<MAP_H;y++) for(let x=0;x<MAP_W;x++) drawTile(x,y,map[y][x]);
        }
        if(!ufoActive) for(let r of resources) if(!r.collected){ ctx.font="26px monospace"; ctx.fillStyle="#fff"; ctx.shadowBlur=4; ctx.fillText(r.type==="flower"?"🌸":r.type==="ore"?"⛏️":"🌿", r.x*40+6, r.y*40+32); }
        ctx.shadowBlur = 6;
        for(let n of npcs) { ctx.fillStyle="#ffe0a3"; ctx.font="28px monospace"; ctx.fillText(n.portrait||"👤", n.x*40+6, n.y*40+32); }
        let enemyList = ufoActive ? ufoEnemies : enemies;
        for(let e of enemyList) {
            ctx.fillStyle="#ff8c6b"; ctx.font="28px monospace"; ctx.fillText(e.icon, e.x*40+6, e.y*40+32);
            let hpPercent = e.hp / e.maxHp;
            ctx.fillStyle="#4a0e0e"; ctx.fillRect(e.x*40+5, e.y*40-5, 30, 5);
            ctx.fillStyle="#e57373"; ctx.fillRect(e.x*40+5, e.y*40-5, 30*hpPercent, 5);
        }

        if(tankActive) {
            for(let e of tankEnemies) {
                if(e.icon === "🪖") {
                    ctx.drawImage(soldierImg, e.x*40, e.y*40, 40, 40);
                } else {
                    ctx.fillStyle="#ff8c6b"; ctx.font="28px monospace"; ctx.fillText(e.icon, e.x*40+6, e.y*40+32);
                }
                let hpPercent = e.hp / e.maxHp;
                ctx.fillStyle="#4a0e0e"; ctx.fillRect(e.x*40+5, e.y*40-5, 30, 5);
                ctx.fillStyle="#e57373"; ctx.fillRect(e.x*40+5, e.y*40-5, 30*hpPercent, 5);
            }
        }
        for(let c of chests) if(!c.opened){ ctx.fillStyle="#c9ae74"; ctx.font="28px monospace"; ctx.fillText("🎁", c.x*40+6, c.y*40+32); }
        if(portal && portal.active && !ufoActive && !tankActive){ ctx.fillStyle="#44ff44"; ctx.font="32px monospace"; ctx.fillText("🌀", portal.x*40+4, portal.y*40+34); }
        if(ufoPortal && ufoPortal.active){ ctx.fillStyle="#88ff88"; ctx.font="32px monospace"; ctx.fillText("🚪", ufoPortal.x*40+4, ufoPortal.y*40+34); }
        if(tankPortal && tankPortal.active){ ctx.fillStyle="#ff8c00"; ctx.font="32px monospace"; ctx.fillText("🚧", tankPortal.x*40+4, tankPortal.y*40+34); }
        ctx.shadowBlur = 10;
        ctx.fillStyle="#3c9eff"; ctx.font="34px monospace"; ctx.fillText("🧙", player.x*40+2, player.y*40+36);
        ctx.shadowBlur = 0;
        ctx.fillStyle="#ffdfaa"; ctx.font="14px monospace"; ctx.fillText(`X: ${player.x} Y: ${player.y}`, 10, 25);
        if(gameState==="dialogue"){ ctx.fillStyle="rgba(0,0,0,0.85)"; ctx.fillRect(0,490,800,110); ctx.fillStyle="#ffdfaa"; ctx.font="16px monospace"; ctx.fillText(`${dialogueNPC.name}: "${dialogueNPC.text}"`,20,530); ctx.fillStyle="#aaa"; ctx.fillText("Пробел",20,570); }
        if(gameState==="battle"){ ctx.fillStyle="rgba(0,0,0,0.9)"; ctx.fillRect(0,0,800,600); ctx.fillStyle="#ffd966"; ctx.font="bold 28px monospace"; ctx.fillText(`⚔️ ${currentEnemy.name}`,300,70); ctx.fillStyle="#fff"; ctx.font="20px monospace"; ctx.fillText(`❤️ Враг: ${currentEnemy.hp}/${currentEnemy.maxHp}`,300,140); ctx.fillText(`❤️ Вы: ${player.hp}/${player.maxHp}`,310,200); ctx.fillText(`✨ Мана: ${player.mp}/${player.maxMp}`,310,250); ctx.fillStyle="#ffbc6e"; ctx.fillText("Атака (A) | Огн. шар (F) | Исцеление (H) | Лед. стрела (I) | Убежать (R)",240,340); }
        if(gameState==="gameover"){ ctx.fillStyle="rgba(0,0,0,0.8)"; ctx.fillRect(0,0,800,600); ctx.fillStyle="#ffaa77"; ctx.font="bold 40px monospace"; if(currentGameLevel===5 && levelCompleted) ctx.fillText("ПОБЕДА!",320,300); else ctx.fillText("GAME OVER",280,300); }
    }
    
    function applyCheatItems() {
        const allItems = [
            { name:"Зелье лечения", type:"potion", value:40, quantity:99 },
            { name:"Большое зелье лечения", type:"potion", value:80, quantity:99 },
            { name:"Кристалл маны", type:"mana", value:30, quantity:99 },
            { name:"Большой кристалл маны", type:"mana", value:80, quantity:99 },
            { name:"Стальной меч", type:"weapon", atkBonus:8, quantity:1 },
            { name:"Кожаный доспех", type:"armor", defBonus:6, quantity:1 },
            { name:"Амулет мудрости", type:"accessory", magBonus:5, quantity:1 },
            { name:"Каменная броня", type:"armor", defBonus:12, quantity:1 },
            { name:"Плащ теней", type:"accessory", magBonus:8, quantity:1 },
            { name:"Меч Бога", type:"weapon", atkBonus:10000000, quantity:1 },
            { name:"Пистолет инопланетянина", type:"weapon", atkBonus:15, quantity:1 },
            { name:"Талисман раздора", type:"talisman", hpPenalty:0.2, dmgBonus:0.3, quantity:1 },
            { name:"Талисман Диониса", type:"talisman_dionysus", quantity:3 },
            { name:"Сфера Электра", type:"sphere", defBonus:5, electric:true, quantity:1 },
            { name:"Сфера танка", type:"sphere", hpBonus:0.05, quantity:1 },
            { name:"Яблоко НЛО", type:"food", quantity:10 },
            { name:"Ключ Этерии", type:"key", quantity:1 },
            { name:"Факел Памяти", type:"material", quantity:1 },
            { name:"Салют Этерии", type:"material", quantity:1 },
            { name:"Клинок Рассветного Молчания", type:"weapon", atkBonus:20, quantity:1 },
            { name:"Стальной Грифон Памяти", type:"mount", quantity:1 },
            { name:"Искра Ветерана", type:"pet", quantity:1 },
            { name:"Цветок лотоса", type:"material", quantity:20 },
            { name:"Кусок руды", type:"material", quantity:20 },
            { name:"Целебная трава", type:"material", quantity:20 },
            { name:"Яд паука", type:"material", quantity:5 },
            { name:"Кристалл босса", type:"material", quantity:1 }
        ];
        for(let item of allItems) {
            let existing = player.inventory.find(i => i.name === item.name);
            if(existing) existing.quantity += item.quantity;
            else player.inventory.push({ ...item });
        }
        player.gold = 999999;
        player.maxHp = 9999; player.hp = 9999;
        player.maxMp = 5000; player.mp = 5000;
        player.level = 99;
        player.xp = 0;
        player.learnedSpells = ["Огненный шар", "Исцеление", "Ледяная стрела", "Метеоритный дождь", "Сфера защиты"];
        applyEquipmentBonuses();
        updateUI();
    }
    
    function saveCleanSnapshot() {
        cleanSnapshot = {
            player: JSON.parse(JSON.stringify(player)),
            map: map.map(r=>[...r]), npcs: JSON.parse(JSON.stringify(npcs)),
            enemies: JSON.parse(JSON.stringify(enemies)), puzzles: JSON.parse(JSON.stringify(puzzles)),
            chests: JSON.parse(JSON.stringify(chests)), resources: JSON.parse(JSON.stringify(resources)),
            portal: portal?{...portal}:null, altarOrder:[...altarOrder],
            currentGameLevel, levelCompleted, ufoActive, tankActive, tankPortal: tankPortal?{...tankPortal}:null, tankEnemies: JSON.parse(JSON.stringify(tankEnemies)), appleBuffRemaining, appleBuffAtkBonus
        };
    }
    
    function restoreCleanSnapshot() {
        if(!cleanSnapshot) return;
        Object.assign(player, cleanSnapshot.player);
        map = cleanSnapshot.map.map(r=>[...r]);
        npcs = JSON.parse(JSON.stringify(cleanSnapshot.npcs));
        enemies = JSON.parse(JSON.stringify(cleanSnapshot.enemies));
        puzzles = JSON.parse(JSON.stringify(cleanSnapshot.puzzles));
        chests = JSON.parse(JSON.stringify(cleanSnapshot.chests));
        resources = JSON.parse(JSON.stringify(cleanSnapshot.resources));
        portal = cleanSnapshot.portal?{...cleanSnapshot.portal}:null;
        altarOrder = [...cleanSnapshot.altarOrder];
        currentGameLevel = cleanSnapshot.currentGameLevel;
        levelCompleted = cleanSnapshot.levelCompleted;
        ufoActive = cleanSnapshot.ufoActive;
        tankActive = cleanSnapshot.tankActive;
        tankPortal = cleanSnapshot.tankPortal ? { ...cleanSnapshot.tankPortal } : null;
        tankEnemies = JSON.parse(JSON.stringify(cleanSnapshot.tankEnemies));
        appleBuffRemaining = cleanSnapshot.appleBuffRemaining;
        appleBuffAtkBonus = cleanSnapshot.appleBuffAtkBonus;
        applyEquipmentBonuses();
        updateUI(); draw();
    }
    
    function handleKey(e){
        let key=e.key;
        if(key==='Shift' && e.code==='ShiftRight'){
            e.preventDefault();
            if(!cheatMode){ if(!cleanSnapshot) saveCleanSnapshot(); cheatMode=true; applyCheatItems(); addCombatLog("Читы включены: получены все предметы"); document.getElementById('editModeInfo').style.display="block"; }
            else{ cheatMode=false; if(cleanSnapshot){ restoreCleanSnapshot(); addCombatLog("Читы выключены: восстановлено честное состояние"); cleanSnapshot=null; } document.getElementById('editModeInfo').style.display="none"; }
            // обновим подсказ в режиме редактора
            const editInfo = document.getElementById('editModeInfo');
            if(editInfo){
                if(cheatMode){
                    editInfo.innerHTML = '🔧 РЕЖИМ РЕДАКТОРА — ЧИТЫ: 1:+500₽ 2:Сфера 3:Спавн Мишеней 4:+8 Осколков 5:Апгрейд 6:Телепорт 7:Водяной\n(правый Shift — отключить)';
                } else {
                    editInfo.innerHTML = '🔧 РЕЖИМ РЕДАКТОРА';
                }
            }
            updateUI(); draw(); return;
        }
        // Горячие клавиши читов (работают только если чит-режим включён)
        if(cheatMode){
            let lower=key.toLowerCase();
            if(lower==='1'){ giveGold(500); e.preventDefault(); return; }
            if(lower==='2'){ giveSphereCheat(); e.preventDefault(); return; }
            if(lower==='3'){ spawnTargets(8); e.preventDefault(); return; }
            if(lower==='4'){ giveShardsCheat(8); e.preventDefault(); return; }
            if(lower==='5'){ tryUpgradeHero(); e.preventDefault(); return; }
            if(lower==='6'){ teleportRandom(); e.preventDefault(); return; }
            if(lower==='7'){ giveWatergunCheat(); e.preventDefault(); return; }
            if(lower==='g'){ toggleGodMode(); e.preventDefault(); return; }
        }
        let lower=key.toLowerCase();
        if(gameState==="battle"){
            if(lower==='a') playerAttack();
            else if(lower==='f') playerCastSpell("Огненный шар");
            else if(lower==='h') playerCastSpell("Исцеление");
            else if(lower==='i') playerCastSpell("Ледяная стрела");
            else if(lower==='r') runFromBattle();
            e.preventDefault(); draw(); return;
        }
        if(gameState==="dialogue"){ if(lower===' '||lower==='escape'){ gameState="explore"; draw(); } e.preventDefault(); return; }
        if(gameState==="explore"){
            if(lower==='arrowup'||lower==='w') tryMove(0,-1);
            else if(lower==='arrowdown'||lower==='s') tryMove(0,1);
            else if(lower==='arrowleft'||lower==='a') tryMove(-1,0);
            else if(lower==='arrowright'||lower==='d') tryMove(1,0);
            else if(lower==='e') interact();
            e.preventDefault();
        }
        if(gameState==="gameover" && lower===' ') resetGame();
    }
    
    function handleMapEdit(e){ if(!cheatMode) return; e.preventDefault(); let rect=canvas.getBoundingClientRect(); let mx=(e.clientX-rect.left)*(800/rect.width); let my=(e.clientY-rect.top)*(600/rect.height); let gx=Math.floor(mx/40), gy=Math.floor(my/40); if(gx<0||gx>=20||gy<0||gy>=15) return; if(e.button===0) map[gy][gx]=0; else if(e.button===2) map[gy][gx]=1; draw(); }
    
    function resetGame() {
        currentGameLevel = 1; levelCompleted = false; ufoActive = false; savedWorld = null;
        ufoEnemies = []; ufoPortal = null; appleBuffRemaining = 0; appleBuffAtkBonus = 0;
        // Сбрасываем состояние танковой зоны при рестарте
        tankActive = false; tankEnemies = []; tankPortal = null;
        generateWorld(1);
        initPlayer();
        altarOrder = [];
        gameState = "explore"; cheatMode = false; cleanSnapshot = null; selectedInvIndex = -1;
        initGrassDetails();
        addCombatLog("Новая игра. Исследуйте Этерию, ищите НЛО!");
        updateUI(); draw();
    }
    
    let lastFrame=0;
    function gameLoop(now){
        let delta=Math.min(0.033, (now-lastFrame)/1000);
        lastFrame=now;
        if(appleBuffRemaining>0){
            appleBuffRemaining-=delta*60;
            if(appleBuffRemaining<=0){ appleBuffRemaining=0; appleBuffAtkBonus=0; addCombatLog("Эффект яблока НЛО закончился."); updateUI(); }
        }
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    function init() {
        initGrassDetails();
        generateWorld(1);
        initPlayer();
        setupShop(); setupCraft();
        updateUI();
        window.addEventListener('keydown', handleKey);
        canvas.addEventListener('mousedown', handleMapEdit);
        canvas.addEventListener('contextmenu', e=>e.preventDefault());
        document.getElementById('useItemBtn').addEventListener('click', useItem);
        document.getElementById('equipItemBtn').addEventListener('click', equipItem);
        document.getElementById('unequipBtn').addEventListener('click', ()=>{ unequipItem('weapon'); unequipItem('armor'); unequipItem('accessory'); unequipItem('talisman'); unequipItem('sphere'); });
        document.getElementById('shopToggleBtn').addEventListener('click', ()=>{ let p=document.getElementById('shopPanel'); p.classList.toggle('active'); if(p.classList.contains('active')) document.getElementById('craftPanel').classList.remove('active'); setupShop(); renderShop(); });
        document.getElementById('craftToggleBtn').addEventListener('click', ()=>{ let p=document.getElementById('craftPanel'); p.classList.toggle('active'); if(p.classList.contains('active')) document.getElementById('shopPanel').classList.remove('active'); renderCraft(); });
        document.getElementById('buyItemBtn').addEventListener('click', buyItem);
        document.getElementById('craftBtn').addEventListener('click', craftItem);
        const summerBtn = document.getElementById('summerToggleBtn'); if(summerBtn) summerBtn.addEventListener('click', toggleSummer);
        const upgradeBtn = document.getElementById('upgradeHeroBtn'); if(upgradeBtn) upgradeBtn.addEventListener('click', tryUpgradeHero);
        document.getElementById('resetGameBtn').addEventListener('click', resetGame);
        requestAnimationFrame(gameLoop);
    }
    
    init();
})();