import * as THREE from 'three';

export class SafeHouseManager {
  constructor(scene, physics, tex, audio) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;

    // Safe House Compound Bounds: x in [12.0 .. 38.0], z in [-1.5 .. 21.5]
    this.bounds = { minX: 11.8, maxX: 38.2, minZ: -1.8, maxZ: 21.8 };
    this.gateOpen = true;
    this.gateSlide = 1.0; // 1 = open, 0 = closed
    this.houseLevel = 1;  // 1..3
    this.generatorFueled = false;
    this.outfitIndex = 0;

    this.interactables = [];
    this.floodLights = [];
    this.gateMesh = null;
    this.repairBayMat = null;

    this._buildCompound();
  }

  _buildCompound() {
    const g = new THREE.Group();
    const plasterMat = new THREE.MeshStandardMaterial({ map: this.tex.housePlaster, roughness: 0.86, metalness: 0.04 });
    const courtyardMat = new THREE.MeshStandardMaterial({ map: this.tex.courtyardTile, roughness: 0.78, metalness: 0.08 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x242830, metalness: 0.78, roughness: 0.36 });
    const woodMat = new THREE.MeshStandardMaterial({ map: this.tex.gunWood, roughness: 0.65 });
    const bedSheet1 = new THREE.MeshStandardMaterial({ color: 0x3b4c5e, roughness: 0.9 });
    const bedSheet2 = new THREE.MeshStandardMaterial({ color: 0x5c4b3b, roughness: 0.9 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92 });
    const rugMat = new THREE.MeshStandardMaterial({ map: this.tex.rugSudan, roughness: 0.92 });

    // 1. Paved Sudanese Courtyard Floor (x: 12..38, z: -2..22)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.22, 24.4), courtyardMat);
    floor.position.set(25.0, 0.02, 10.0);
    floor.receiveShadow = true;
    g.add(floor);

    // 2. Perimeter Compound Brick Walls (South z=21.8, North z=-1.8, East x=38, Front x=12.2 with 8.4m gate opening)
    const addWall = (cx, cz, w, h, d, collide = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat);
      m.position.set(cx, h * 0.5, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      if (collide) this.physics.addBox(cx, cz, w, d);
    };

    // North & South compound walls
    addWall(25.0, -1.8, 26.2, 3.1, 0.65);
    addWall(25.0, 21.8, 26.2, 3.1, 0.65);
    // East compound back wall
    addWall(38.0, 10.0, 0.65, 4.4, 24.0);
    // Front West walls flanking the wide 8.4m vehicle gate (opening at z: 5.8..14.2)
    addWall(12.2, 2.0, 0.65, 3.1, 7.6);
    addWall(12.2, 18.0, 0.65, 3.1, 7.6);

    // Gate Overhead Steel Arch + Clean Arabic Nameplate Sign
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 9.2), darkSteel);
    archBeam.position.set(12.2, 3.85, 10.0);
    g.add(archBeam);
    const houseSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.7),
      new THREE.MeshBasicMaterial({ map: this.tex.signSafehouse })
    );
    houseSign.rotation.y = -Math.PI / 2;
    houseSign.position.set(11.78, 4.15, 10.0);
    g.add(houseSign);

    // Sliding Heavy Iron Gate (animates smoothly open/closed!)
    this.gateMesh = new THREE.Group();
    this.gateMesh.position.set(12.2, 0, 10.0);
    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 8.2), darkSteel);
    gateFrame.position.y = 1.5;
    this.gateMesh.add(gateFrame);
    for (let bz = -3.6; bz <= 3.6; bz += 0.8) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 6), new THREE.MeshStandardMaterial({ color: 0x3b424f, metalness: 0.85 }));
      bar.position.set(0, 1.5, bz);
      this.gateMesh.add(bar);
    }
    g.add(this.gateMesh);

    // 3. Courtyard Parking & Vehicle Repair Bay (x: 19, z: 16.5)
    this.repairBayMat = new THREE.MeshBasicMaterial({ color: 0xd4a853, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const bayOutline = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.95, 4), this.repairBayMat);
    bayOutline.rotation.x = -Math.PI / 2;
    bayOutline.rotation.z = Math.PI / 4;
    bayOutline.position.set(19.0, 0.16, 16.5);
    g.add(bayOutline);

    // Courtyard Shade Pergola over Parking Bay
    const pergola = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 6.4), woodMat);
    pergola.position.set(19.0, 3.65, 16.5);
    g.add(pergola);

    // 4. Courtyard Diesel Generator (Mission 1 Target! x: 15.6, z: 2.0)
    const genGroup = new THREE.Group();
    genGroup.position.set(15.6, 0.12, 2.0);
    const genBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.0), new THREE.MeshStandardMaterial({ color: 0x8a2c24, roughness: 0.45, metalness: 0.55 }));
    genBody.position.y = 0.58;
    const genPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), darkSteel);
    genPipe.position.set(0.6, 1.35, 0);
    this.genLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    this.genLed.position.set(-0.7, 0.95, 0.52);
    genGroup.add(genBody, genPipe, this.genLed);
    g.add(genGroup);
    this.physics.addBox(15.6, 2.0, 1.8, 1.1);

    // 5. House Interior Structure (x: 26..37.8, z: -1.5..21.5, wide 4m entrance doorway at x=26, z: 8..12)
    addWall(26.0, 3.2, 0.55, 4.3, 9.6);   // Front house wall North of doorway
    addWall(26.0, 16.8, 0.55, 4.3, 9.6);  // Front house wall South of doorway
    // Doorway lintel & full House Roof Slab
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.2, 4.2), plasterMat);
    lintel.position.set(26.0, 3.7, 10.0);
    g.add(lintel);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.35, 24.2), plasterMat);
    roof.position.set(32.0, 4.35, 10.0);
    g.add(roof);

    // Warm Interior Ceiling Light & Sudanese Floor Rug
    const roomLight = new THREE.PointLight(0xffcf88, 16, 18, 1.4);
    roomLight.position.set(31.8, 3.8, 10.0);
    g.add(roomLight);
    this.roomLight = roomLight;

    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 7.6), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(31.6, 0.15, 10.0);
    g.add(rug);

    // 6. TWO REAL BEDS inside the bedroom (Bed 1 for Player, Bed 2 for Co-op Partner!)
    const buildBed = (bx, bz, sheetMat) => {
      const b = new THREE.Group();
      b.position.set(bx, 0.12, bz);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 1.35), woodMat);
      frame.position.y = 0.24;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 1.24), sheetMat);
      mattress.position.y = 0.5;
      const headBoard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 1.38), woodMat);
      headBoard.position.set(1.12, 0.55, 0);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.92), pillowMat);
      pillow.position.set(0.76, 0.68, 0);
      b.add(frame, mattress, headBoard, pillow);
      g.add(b);
      this.physics.addBox(bx, bz, 2.35, 1.35);
    };
    buildBed(35.6, 4.6, bedSheet1);
    buildBed(35.6, 15.4, bedSheet2);

    // 7. Tactical Operations & Mission Desk (x: 31.2, z: 10.0)
    const desk = new THREE.Group();
    desk.position.set(31.2, 0.12, 10.0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 2.6), woodMat);
    top.position.y = 0.85;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, 0.12), darkSteel); leg1.position.set(0, 0.41, -1.15);
    const leg2 = leg1.clone(); leg2.position.z = 1.15;
    const mapPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.35), new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.85 }));
    mapPaper.rotation.x = -Math.PI / 2; mapPaper.position.set(0, 0.91, -0.2);
    const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.42), darkSteel);
    radioBox.position.set(0.1, 1.02, 0.78);
    const radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    radioLed.position.set(-0.08, 1.06, 0.78);
    desk.add(top, leg1, leg2, mapPaper, radioBox, radioLed);
    g.add(desk);
    this.physics.addBox(31.2, 10.0, 1.5, 2.6);

    // 8. Armory & Wardrobe Locker (x: 28.4, z: 1.4)
    const locker = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.75), darkSteel);
    locker.position.set(28.4, 1.22, 1.4);
    g.add(locker);
    this.physics.addBox(28.4, 1.4, 1.6, 0.8);

    // Courtyard Floodlight (turns brighter once Generator is fueled or Level 3 upgraded)
    const yardLight = new THREE.PointLight(0xffc97a, 10, 24, 1.5);
    yardLight.position.set(19.0, 4.2, 10.0);
    g.add(yardLight);
    this.floodLights.push(yardLight);

    this.scene.add(g);

    // Register Safe House Interactive Stations
    this.interactables = [
      { id: 'gate',      type: 'house_gate',   pos: new THREE.Vector3(12.2, 1.4, 10.0), radius: 4.5, label: 'فتح / إغلاق بوابة الحوش الحديدية' },
      { id: 'generator', type: 'house_gen',    pos: new THREE.Vector3(15.6, 1.0, 2.0),  radius: 3.4, label: 'تزويد مولّد المنزل بالوقود' },
      { id: 'bed1',      type: 'house_bed',    pos: new THREE.Vector3(34.2, 1.0, 4.6),  radius: 3.4, label: 'النوم حتى الصباح (حفظ وتعافٍ كامل)' },
      { id: 'bed2',      type: 'house_bed',    pos: new THREE.Vector3(34.2, 1.0, 15.4), radius: 3.4, label: 'سرير الشريك — النوم الجماعي حتى الصباح' },
      { id: 'desk',      type: 'house_desk',   pos: new THREE.Vector3(30.4, 1.1, 10.0), radius: 3.4, label: 'طاولة المهمات وتطوير المنزل' },
      { id: 'armory',    type: 'house_armory', pos: new THREE.Vector3(28.4, 1.2, 2.0),  radius: 3.2, label: 'خزانة الأسلحة وتبديل الملابس' }
    ];
  }

  isInsideSafeZone(x, z) {
    return x >= this.bounds.minX && x <= this.bounds.maxX && z >= this.bounds.minZ && z <= this.bounds.maxZ;
  }

  setGateOpen(open, playSfx = true) {
    this.gateOpen = !!open;
    this.physics.setSafeGateClosed(!this.gateOpen);
    if (playSfx) this.audio.play('gate_metal', { volume: 0.85 });
    return this.gateOpen;
  }

  toggleGate() {
    return this.setGateOpen(!this.gateOpen, true);
  }

  setGeneratorFueled(val) {
    this.generatorFueled = !!val;
    if (this.genLed) this.genLed.material.color.setHex(this.generatorFueled ? 0x4ade80 : 0xdc2626);
    for (const fl of this.floodLights) fl.intensity = this.generatorFueled ? 28 : 10;
  }

  setHouseLevel(lvl) {
    this.houseLevel = Math.max(1, Math.min(3, lvl));
    if (this.houseLevel >= 2 && this.repairBayMat) {
      this.repairBayMat.color.setHex(0x4ade80);
      this.repairBayMat.opacity = 0.55;
    }
    if (this.houseLevel >= 3) {
      for (const fl of this.floodLights) fl.intensity = 38;
    }
  }

  findNearbyAction(pos) {
    let best = null;
    let bestD = Infinity;
    for (const it of this.interactables) {
      const d = Math.hypot(pos.x - it.pos.x, pos.z - it.pos.z);
      if (d < it.radius && d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }

  update(dt) {
    const target = this.gateOpen ? 1.0 : 0.0;
    this.gateSlide = THREE.MathUtils.lerp(this.gateSlide, target, dt * 4.5);
    if (this.gateMesh) {
      // Slide gate cleanly sideways along North compound wall
      this.gateMesh.position.z = 10.0 - this.gateSlide * 7.8;
    }
  }
}
