import * as THREE from 'three';

// ==========================================
// 1. 場景、相機與渲染器初始化
// ==========================================
const container = document.getElementById('scene-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // 清爽天空藍
scene.fog = new THREE.Fog(0x87ceeb, 28, 70);  // 遠方霧氣增加深度感

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// ==========================================
// 2. 燈光設定
// ==========================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.9);
sunLight.position.set(16, 28, 14);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 80;
sunLight.shadow.camera.left = -24;
sunLight.shadow.camera.right = 24;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -24;
scene.add(sunLight);

// ==========================================
// 3. 40x40 草地與多條小鎮道路
// ==========================================
const TOWN_HALF = 20; // 40x40 地圖範圍：x 與 z 皆在 [-20, 20]

const grassMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.85 })
);
grassMesh.rotation.x = -Math.PI / 2;
grassMesh.receiveShadow = true;
scene.add(grassMesh);

// 建立柏油道路輔助函式
const roadMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.9 });
function addRoad(x, z, width, length, y = 0.01) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, length), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(x, y, z);
  road.receiveShadow = true;
  scene.add(road);
}

// 多條道路：中央南北大道、南側橫向街、北側支道
addRoad(0, 0, 4.2, 40, 0.01);     // 南北主幹道
addRoad(0, 6, 40, 4.0, 0.015);    // 東西橫向主街
addRoad(0, -6, 26, 3.2, 0.02);    // 北區橫向街

// 道路中央白色虛線
const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
for (let z = -18; z <= 18; z += 3) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.2), dashMat);
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(0, 0.025, z);
  scene.add(dash);
}
for (let x = -18; x <= 18; x += 3) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.16), dashMat);
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(x, 0.025, 6);
  scene.add(dash);
}

// ==========================================
// 4. 碰撞箱與建築群（4+ 棟彩色房子 + 深紫色電玩店 + 樹木）
// ==========================================
// 每個碰撞箱為 { minX, maxX, minZ, maxZ }，避免主角穿過建築與樹幹
const colliders = [];

function registerCollider(x, z, halfW, halfD) {
  colliders.push({
    minX: x - halfW,
    maxX: x + halfW,
    minZ: z - halfD,
    maxZ: z + halfD
  });
}

// 一般房子：方塊屋身 + 四角錐屋頂
function createHouse(x, z, w, h, d, wallColor, roofColor) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7 })
  );
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  // ConeGeometry 設 4 邊即為四角錐屋頂
  const roofHeight = h * 0.65;
  const roofRadius = Math.max(w, d) * 0.74;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(roofRadius, roofHeight, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.75 })
  );
  roof.position.y = h + roofHeight / 2;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  house.add(roof);

  // 小門裝飾
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.7, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x5d4037 })
  );
  door.position.set(0, 0.85, d / 2 + 0.05);
  house.add(door);

  scene.add(house);
  registerCollider(x, z, w / 2 + 0.35, d / 2 + 0.35);
}

// 建立 5 棟顏色不同的房子（滿足「4多棟顏色不同的房子」）
createHouse(-10, -11, 4.6, 3.0, 4.4, 0xf59e0b, 0xb91c1c); // 琥珀橘 + 紅屋頂
createHouse(10, -11, 4.8, 3.3, 4.4, 0x38bdf8, 0x1d4ed8);  // 天空藍 + 深藍屋頂
createHouse(-11, 12, 4.8, 3.1, 4.6, 0xa3e635, 0x15803d);  // 草綠屋 + 墨綠屋頂
createHouse(11, 12, 5.2, 3.4, 4.6, 0xfb7185, 0x9d174d);   // 粉紅屋 + 紫紅屋頂
createHouse(-15, 0, 4.2, 2.9, 4.2, 0xfde047, 0xd97706);   // 鵝黃屋 + 橘褐屋頂

// --- 建立深紫色大房子：「GAME 電玩店」 ---
const arcade = {
  x: 0,
  z: -12.5,
  w: 7.4,
  h: 4.6,
  d: 5.4,
  doorW: 1.5,
  doorH: 2.4
};

const arcadeGroup = new THREE.Group();
arcadeGroup.position.set(arcade.x, 0, arcade.z);

// 深紫色大屋身
const arcadeBody = new THREE.Mesh(
  new THREE.BoxGeometry(arcade.w, arcade.h, arcade.d),
  new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.45 })
);
arcadeBody.position.y = arcade.h / 2;
arcadeBody.castShadow = true;
arcadeBody.receiveShadow = true;
arcadeGroup.add(arcadeBody);

// 電玩店四角錐屋頂
const arcadeRoof = new THREE.Mesh(
  new THREE.ConeGeometry(5.5, 2.3, 4),
  new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.5 })
);
arcadeRoof.position.y = arcade.h + 1.15;
arcadeRoof.rotation.y = Math.PI / 4;
arcadeRoof.castShadow = true;
arcadeGroup.add(arcadeRoof);

// 門框後方深色店內空間（開門時更有進店的立體感）
const insideDark = new THREE.Mesh(
  new THREE.PlaneGeometry(arcade.doorW, arcade.doorH),
  new THREE.MeshBasicMaterial({ color: 0x090014 })
);
insideDark.position.set(0, arcade.doorH / 2, arcade.d / 2 + 0.01);
arcadeGroup.add(insideDark);

// 門的轉軸（Pivot）放在門框左側邊緣，讓門可以真實繞著門邊轉開
const doorPivot = new THREE.Group();
doorPivot.position.set(-arcade.doorW / 2, 0, arcade.d / 2 + 0.04);

const doorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(arcade.doorW, arcade.doorH, 0.14),
  new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.35 })
);
// 門片中心往右偏移一半寬度，對齊左側轉軸
doorMesh.position.set(arcade.doorW / 2, arcade.doorH / 2, 0);
doorMesh.castShadow = true;
doorPivot.add(doorMesh);
arcadeGroup.add(doorPivot);

// 用 CanvasTexture 製作屋頂招牌：「GAME 電玩店」（霓虹粉紅字）
function createNeonSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#140326';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 霓虹粉紅外框
  ctx.strokeStyle = '#ff2a9d';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // 霓虹粉紅發光字體
  ctx.fillStyle = '#ff70c8';
  ctx.shadowColor = '#ff008c';
  ctx.shadowBlur = 24;
  ctx.font = 'bold 62px "Microsoft JhengHei", "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME 電玩店', canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const signMesh = new THREE.Mesh(
  new THREE.BoxGeometry(5.2, 1.45, 0.32),
  new THREE.MeshBasicMaterial({ map: createNeonSignTexture() })
);
signMesh.position.set(0, arcade.h + 0.75, arcade.d / 2 + 0.25);
arcadeGroup.add(signMesh);

scene.add(arcadeGroup);
registerCollider(arcade.x, arcade.z, arcade.w / 2 + 0.35, arcade.d / 2 + 0.35);

// 電玩店門口位置（面向 +Z 南方）
const doorFrontPos = new THREE.Vector3(
  arcade.x,
  0,
  arcade.z + arcade.d / 2 + 0.65
);

// 建立樹木（圓柱樹幹 + 圓錐樹冠）
function createTree(x, z) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 1.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 })
  );
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(1.25, 2.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
  );
  crown.position.y = 2.5;
  crown.castShadow = true;
  tree.add(crown);

  scene.add(tree);
  registerCollider(x, z, 0.45, 0.45);
}

const treeCoords = [
  [-5.5, -13], [5.5, -13], [-16, -15], [16, -15],
  [-5.5, -2.5], [5.5, -2.5], [15, -2], [-6, 2.5],
  [6, 2.5], [-16, 17], [16, 17], [-5, 13], [5, 13]
];
treeCoords.forEach(([x, z]) => createTree(x, z));

// ==========================================
// 5. 建立主角（方塊身體、球形頭、圓柱手腳、紅色帽子）
// ==========================================
const player = new THREE.Group();
player.position.set(0, 0, 2.5);
player.rotation.y = Math.PI; // 面向北方（朝向電玩店）

const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3, roughness: 0.6 });
const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
const redHatMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

// 方塊身體
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.9, 0.42), shirtMat);
torso.position.y = 1.05;
torso.castShadow = true;
player.add(torso);

// 球形頭
const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), skinMat);
head.position.y = 1.86;
head.castShadow = true;
player.add(head);

// 紅色帽子（帽冠 + 帽簷）
const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.37, 0.24, 18), redHatMat);
hatTop.position.y = 2.16;
hatTop.castShadow = true;
player.add(hatTop);

const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 18), redHatMat);
hatBrim.position.set(0, 2.05, 0.1); // 往前延伸作為帽簷，方便辨識正面朝向
hatBrim.castShadow = true;
player.add(hatBrim);

// 圓柱手腳（Pivot 設在關節處，方便擺動與舉手）
function createLimb(radius, length, mat, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);

  const limb = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 12),
    mat
  );
  limb.position.y = -length / 2;
  limb.castShadow = true;
  pivot.add(limb);

  player.add(pivot);
  return pivot;
}

const leftArm = createLimb(0.11, 0.72, skinMat, -0.49, 1.44);
const rightArm = createLimb(0.11, 0.72, skinMat, 0.49, 1.44);
const leftLeg = createLimb(0.13, 0.62, pantsMat, -0.2, 0.62);
const rightLeg = createLimb(0.13, 0.62, pantsMat, 0.2, 0.62);

scene.add(player);

// ==========================================
// 6. 操作輸入（鍵盤、手機按鈕、點擊地面移動）
// ==========================================
const inputState = {
  up: false,
  down: false,
  left: false,
  right: false
};
let targetPoint = null; // 滑鼠或觸控點擊小鎮某處時的目標座標

// 狀態機：EXPLORING（自由走動）、ENTERING（開門進店）、PLAYING_GAME（p5.js 遊戲中）、EXITING（破關跑出門慶祝）
let mode = 'EXPLORING';
let stateTime = 0;

const promptBanner = document.getElementById('prompt-banner');
const clearBanner = document.getElementById('clear-banner');
const blackoutOverlay = document.getElementById('blackout-overlay');
const gameIframe = document.getElementById('game-iframe');

function canStandAt(x, z) {
  // 限制在 40x40 小鎮邊界內
  const margin = 0.75;
  if (x < -TOWN_HALF + margin || x > TOWN_HALF - margin || z < -TOWN_HALF + margin || z > TOWN_HALF - margin) {
    return false;
  }
  // 檢查是否碰到任何房子或樹木
  for (const box of colliders) {
    if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) {
      return false;
    }
  }
  return true;
}

function triggerOpenDoor() {
  if (mode !== 'EXPLORING') return;
  const distToDoor = player.position.distanceTo(doorFrontPos);
  if (distToDoor <= 2.0) {
    mode = 'ENTERING';
    stateTime = 0;
    targetPoint = null;
    promptBanner.classList.add('hidden');
    clearBanner.classList.add('hidden');
  }
}

// 鍵盤控制
window.addEventListener('keydown', (e) => {
  if (mode !== 'EXPLORING') return;
  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') {
    inputState.up = true;
    targetPoint = null;
  } else if (key === 'arrowdown' || key === 's') {
    inputState.down = true;
    targetPoint = null;
  } else if (key === 'arrowleft' || key === 'a') {
    inputState.left = true;
    targetPoint = null;
  } else if (key === 'arrowright' || key === 'd') {
    inputState.right = true;
    targetPoint = null;
  } else if (key === 'e') {
    triggerOpenDoor();
  }
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') inputState.up = false;
  if (key === 'arrowdown' || key === 's') inputState.down = false;
  if (key === 'arrowleft' || key === 'a') inputState.left = false;
  if (key === 'arrowright' || key === 'd') inputState.right = false;
});

// 手機方向鍵與 E 鍵綁定
function bindHoldButton(btnId, dirKey) {
  const btn = document.getElementById(btnId);
  const press = (e) => {
    e.preventDefault();
    if (mode === 'EXPLORING') {
      inputState[dirKey] = true;
      targetPoint = null;
    }
  };
  const release = (e) => {
    e.preventDefault();
    inputState[dirKey] = false;
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
}

bindHoldButton('btn-up', 'up');
bindHoldButton('btn-down', 'down');
bindHoldButton('btn-left', 'left');
bindHoldButton('btn-right', 'right');

document.getElementById('btn-e').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  triggerOpenDoor();
});

// 點擊小鎮地面某處，讓角色走到該點
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (mode !== 'EXPLORING' || e.button !== 0) return;

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(grassMesh);
  if (hits.length > 0) {
    const p = hits[0].point;
    targetPoint = new THREE.Vector3(
      THREE.MathUtils.clamp(p.x, -TOWN_HALF + 0.8, TOWN_HALF - 0.8),
      0,
      THREE.MathUtils.clamp(p.z, -TOWN_HALF + 0.8, TOWN_HALF - 0.8)
    );
  }
});

// ==========================================
// 7. 接收 p5.js 遊戲破關訊息（postMessage）
// ==========================================
window.addEventListener('message', (event) => {
  const payload = event.data;
  if (!payload || payload.type !== 'game-cleared') return;

  const score = typeof payload.score === 'number' ? payload.score : 0;

  // 關閉全螢幕 iframe 並解除黑屏
  gameIframe.classList.add('hidden');
  gameIframe.src = 'about:blank';
  blackoutOverlay.classList.remove('active');

  // 顯示畫面上方中央的過關橫幅
  clearBanner.textContent = `闖關完成！得分 ${score} / 3`;
  clearBanner.classList.remove('hidden');

  // 將主角放在電玩店門內，準備往外跑出來（+Z 方向為門外）
  player.position.set(arcade.x, 0, arcade.z + arcade.d / 2 - 0.35);
  player.rotation.y = 0;
  doorPivot.rotation.y = -Math.PI / 2;

  mode = 'EXITING';
  stateTime = 0;
});

// ==========================================
// 8. 角色移動、手腳動畫、相機跟隨與主迴圈
// ==========================================
const clock = new THREE.Clock();
let walkPhase = 0;

function animateLimbs(step) {
  walkPhase += step;
  const swing = Math.sin(walkPhase) * 0.65;
  leftArm.rotation.x = swing;
  rightArm.rotation.x = -swing;
  leftLeg.rotation.x = -swing;
  rightLeg.rotation.x = swing;
}

function resetLimbs() {
  leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, 0.25);
  rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, 0.25);
  leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, 0.25);
  rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, 0.25);
}

// 分軸嘗試移動，撞到房子時停住或沿牆面滑動，不會穿模
function moveWithCollision(dx, dz) {
  let moved = false;
  if (canStandAt(player.position.x + dx, player.position.z)) {
    player.position.x += dx;
    moved = true;
  }
  if (canStandAt(player.position.x, player.position.z + dz)) {
    player.position.z += dz;
    moved = true;
  }
  return moved;
}

function updateExploring(dt) {
  const moveSpeed = 5.5;
  const turnSpeed = 3.2;
  let moving = false;

  if (inputState.left) player.rotation.y += turnSpeed * dt;
  if (inputState.right) player.rotation.y -= turnSpeed * dt;

  const forwardInput = (inputState.up ? 1 : 0) - (inputState.down ? 1 : 0);
  if (forwardInput !== 0) {
    const dx = Math.sin(player.rotation.y) * moveSpeed * forwardInput * dt;
    const dz = Math.cos(player.rotation.y) * moveSpeed * forwardInput * dt;
    moveWithCollision(dx, dz);
    moving = true;
  }

  // 若是點擊地面移動，朝目標點前進
  if (!moving && targetPoint) {
    const diff = new THREE.Vector3().subVectors(targetPoint, player.position);
    diff.y = 0;
    const dist = diff.length();
    if (dist > 0.2) {
      player.rotation.y = Math.atan2(diff.x, diff.z);
      const stepDist = Math.min(moveSpeed * dt, dist);
      const dx = (diff.x / dist) * stepDist;
      const dz = (diff.z / dist) * stepDist;
      const ok = moveWithCollision(dx, dz);
      if (!ok) {
        targetPoint = null;
      } else {
        moving = true;
      }
    } else {
      targetPoint = null;
    }
  }

  if (moving) {
    animateLimbs(dt * 12);
  } else {
    resetLimbs();
  }

  // 電玩店門口 2 公尺內顯示「按 E 開門」
  const nearDoor = player.position.distanceTo(doorFrontPos) <= 2.0;
  promptBanner.classList.toggle('hidden', !nearDoor);
}

function updateEntering(dt) {
  stateTime += dt;

  // 0.0s ~ 0.6s：門繞著左側門軸轉開 90 度
  if (stateTime <= 0.6) {
    const t = stateTime / 0.6;
    doorPivot.rotation.y = -t * (Math.PI / 2);
    player.position.x = THREE.MathUtils.lerp(player.position.x, arcade.x, 0.2);
    player.rotation.y = Math.PI;
  }
  // 0.6s ~ 1.5s：主角走進門裡，畫面漸漸變黑
  else if (stateTime <= 1.5) {
    player.position.z -= 2.2 * dt;
    animateLimbs(dt * 12);
    if (stateTime >= 0.9) {
      blackoutOverlay.classList.add('active');
    }
  }
  // 1.5s 後：顯示 game/index.html 並讓 iframe 取得鍵盤焦點
  else {
    mode = 'PLAYING_GAME';
    gameIframe.classList.remove('hidden');
    gameIframe.onload = () => {
      gameIframe.focus();
      if (gameIframe.contentWindow) {
        gameIframe.contentWindow.focus();
      }
    };
    gameIframe.src = 'game/index.html';
    setTimeout(() => {
      gameIframe.focus();
      if (gameIframe.contentWindow) {
        gameIframe.contentWindow.focus();
      }
    }, 100);
  }
}

function updateExiting(dt) {
  stateTime += dt;

  // 0.0s ~ 0.75s：主角從電玩店門往外跑出來
  if (stateTime <= 0.75) {
    player.position.z += 3.2 * dt;
    animateLimbs(dt * 16);
  }
  // 0.75s ~ 1.55s：跳一下並舉起雙手，同時門慢慢關上
  else if (stateTime <= 1.55) {
    const t = (stateTime - 0.75) / 0.8;
    player.position.y = Math.sin(t * Math.PI) * 0.85;
    leftArm.rotation.x = -Math.PI * 0.92;
    rightArm.rotation.x = -Math.PI * 0.92;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    doorPivot.rotation.y = -(1 - t) * (Math.PI / 2);
  }
  // 1.55s 後：門完全關上、放下雙手，恢復自由走動
  else {
    player.position.y = 0;
    leftArm.rotation.x = 0;
    rightArm.rotation.x = 0;
    doorPivot.rotation.y = 0;
    mode = 'EXPLORING';
  }
}

function updateCamera() {
  // 相機放在主角後方 6.5 公尺、上方 4.2 公尺並平滑跟隨
  const followOffset = new THREE.Vector3(0, 4.2, -6.5);
  followOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
  const desiredPos = player.position.clone().add(followOffset);

  camera.position.lerp(desiredPos, 0.12);
  const lookTarget = player.position.clone().add(new THREE.Vector3(0, 1.4, 0));
  camera.lookAt(lookTarget);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (mode === 'EXPLORING') {
    updateExploring(dt);
  } else if (mode === 'ENTERING') {
    updateEntering(dt);
  } else if (mode === 'EXITING') {
    updateExiting(dt);
  }

  updateCamera();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
