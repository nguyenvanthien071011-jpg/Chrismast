const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070c18);
    scene.fog = new THREE.FogExp2(0x091020, 0.022);

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 3.6, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 2.7, 0);

    const homeCameraPosition = new THREE.Vector3(0, window.innerWidth < 640 ? 4.1 : 3.6, window.innerWidth < 640 ? 13.2 : 10.5);
    const homeCameraTarget = new THREE.Vector3(0, 2.7, 0);
    camera.position.copy(homeCameraPosition);
    let cameraTween = null;

    function createWoodTexture(baseHex, grainHex) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = grainHex;
      for (let i = 0; i < 120; i++) {
        ctx.lineWidth = Math.random() * 3 + 1;
        ctx.globalAlpha = Math.random() * 0.35 + 0.1;
        const y = Math.random() * 512;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 18, 340, y + (Math.random() - 0.5) * 18, 512, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      for (let y = 0; y < 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createBrickTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 512, 512);
      const rows = 10, cols = 4, bh = 512 / rows, bw = 512 / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw / 2);
        for (let col = -1; col <= cols; col++) {
          const shade = 100 + Math.floor(Math.random() * 45);
          ctx.fillStyle = `rgb(${shade + 35}, ${Math.floor(shade * 0.32)}, ${Math.floor(shade * 0.25)})`;
          ctx.beginPath();
          ctx.roundRect(col * bw + offset + 4, r * bh + 4, bw - 8, bh - 8, 5);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.5, 1.5);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    const woodFloorTex = createWoodTexture('#5a3219', '#2b1608');
    const woodWallTex = createWoodTexture('#3b2111', '#1f1006');
    const brickTex = createBrickTexture();

    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.1);
    dirLight.position.set(6, 12, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const cabinGroup = new THREE.Group();
    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.25, 18),
      new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.55, metalness: 0.08 })
    );
    woodFloor.receiveShadow = true;
    woodFloor.position.set(0, -0.1, -1);
    cabinGroup.add(woodFloor);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, 0.06, 64),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.92 })
    );
    rug.receiveShadow = true;
    rug.position.set(0, 0.06, 0);
    cabinGroup.add(rug);

    const rugBorder = new THREE.Mesh(
      new THREE.TorusGeometry(5.55, 0.09, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.35 })
    );
    rugBorder.rotation.x = Math.PI / 2;
    rugBorder.position.set(0, 0.09, 0);
    cabinGroup.add(rugBorder);

    const wallMat = new THREE.MeshStandardMaterial({ map: woodWallTex, roughness: 0.85 });
    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 0.3), wallMat);
    backWallLeft.position.set(-7, 4.4, -7.5);
    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 0.3), wallMat);
    backWallRight.position.set(7, 4.4, -7.5);
    const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(6, 2.5, 0.3), wallMat);
    backWallTop.position.set(0, 7.65, -7.5);
    const backWallBottom = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, 0.3), wallMat);
    backWallBottom.position.set(0, 1.1, -7.5);
    cabinGroup.add(backWallLeft, backWallRight, backWallTop, backWallBottom);

    // Hai bức tường hồi hai bên, tạo cảm giác căn phòng gỗ khép kín.
    const sideWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 8.5, 13), wallMat);
    sideWallLeft.position.set(-10.8, 4.15, -1.0);
    sideWallLeft.receiveShadow = true;
    const sideWallRight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 8.5, 13), wallMat);
    sideWallRight.position.set(10.8, 4.15, -1.0);
    sideWallRight.receiveShadow = true;
    cabinGroup.add(sideWallLeft, sideWallRight);

    // Nẹp gỗ và dây đèn vàng ấm chạy dọc hai bức tường.
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.55 });
    [-10.62, 10.62].forEach((x) => {
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 13), trimMat);
      baseTrim.position.set(x, 0.28, -1.0);
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 13), trimMat);
      topTrim.position.set(x, 7.95, -1.0);
      cabinGroup.add(baseTrim, topTrim);
    });

    const fireplace = new THREE.Group();
    fireplace.position.set(-6.2, 0, -5.6);
    fireplace.rotation.y = Math.PI / 5;

    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });
    const mantleMat = new THREE.MeshStandardMaterial({ map: woodWallTex, roughness: 0.5, metalness: 0.1 });

    const fpBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.8), brickMat);
    fpBack.position.set(0, 1.2, -0.35);
    fpBack.castShadow = true;
    const fpLeft = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 1.1), brickMat);
    fpLeft.position.set(-1.0, 1.05, 0);
    fpLeft.castShadow = true;
    const fpRight = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 1.1), brickMat);
    fpRight.position.set(1.0, 1.05, 0);
    fpRight.castShadow = true;
    const fpMantle = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 1.45), mantleMat);
    fpMantle.position.set(0, 2.2, 0.05);
    fpMantle.castShadow = true;

    const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 10), logMat);
    log1.rotation.z = Math.PI / 2.2;
    log1.position.set(0, 0.22, 0.05);
    const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.0, 10), logMat);
    log2.rotation.z = -Math.PI / 2.3;
    log2.position.set(0, 0.34, 0.12);

    const flames = [];
    [0xff5500, 0xff9900, 0xffcc00].forEach((col, i) => {
      const fMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.24 - i * 0.04, 0.72 - i * 0.1, 12),
        new THREE.MeshBasicMaterial({ color: col })
      );
      fMesh.position.set((i - 1) * 0.22, 0.65, 0.1);
      fireplace.add(fMesh);
      flames.push({ mesh: fMesh, baseY: fMesh.position.y, phase: i * 1.4 });
    });

    const fireLight = new THREE.PointLight(0xff7b16, 5.2, 17);
    fireLight.position.set(0, 1.1, 1.0);
    // Ánh lửa hắt vàng cam lên nền và tường, kèm quầng sáng ngay miệng lò.
    const fireGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.55),
      new THREE.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    fireGlow.position.set(0, 0.9, 0.58);
    const emberLight = new THREE.PointLight(0xffb347, 1.8, 8);
    emberLight.position.set(0, 0.55, 1.35);
    fireplace.add(fpBack, fpLeft, fpRight, fpMantle, log1, log2, fireLight, emberLight, fireGlow);

    // Viền đá sáng ấm quanh miệng lò.
    const hearthGlow = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.12, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x9a4b1e, emissive: 0x6b2408, emissiveIntensity: 0.65, roughness: 0.7 })
    );
    hearthGlow.position.set(0, 0.12, 0.28);
    fireplace.add(hearthGlow);

    const stockings = [];
    [-0.85, 0, 0.85].forEach((sx, idx) => {
      const sockGroup = new THREE.Group();
      sockGroup.position.set(sx, 2.05, 0.72);
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.13, 0.55, 14),
        new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x15803d : 0xdc2626, roughness: 0.8 })
      );
      leg.position.y = -0.28;
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.16, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
      );
      cuff.position.y = -0.04;
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 14, 14),
        new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x15803d : 0xdc2626, roughness: 0.8 })
      );
      foot.scale.set(1, 0.85, 1.45);
      foot.position.set(0, -0.53, 0.08);
      sockGroup.add(leg, cuff, foot);
      fireplace.add(sockGroup);
      stockings.push({ mesh: sockGroup, phase: idx * 1.2 });
    });

    cabinGroup.add(fireplace);
    scene.add(cabinGroup);

    const WISHES = [
      { name: 'Hương Phạm', text: 'Chúc Hương Phạm mùa Giáng Sinh rực rỡ như top 1 phím thủ của box! Giữ lửa 🔥6 bền vững và luôn cười tươi mỗi ngày nhé!' },
      { name: 'YkcebKalr Và BedyBlack', text: 'Chúc YkcebKalr và BedyBlack có một mùa Giáng Sinh ấm áp, luôn ăn ý, vui vẻ và giữ vững chuỗi lửa 🔥6 nhé!' },
      { name: 'Nguyễn Việt Phát', text: 'Chúc Nguyễn Việt Phát Noel an lành, mọi việc thuận lợi, gõ phím luôn mượt mà và lúc nào cũng tràn đầy năng lượng!' },
      { name: 'Xuan Nih', text: 'Chúc Xuan Nih mùa Noel ngập tràn quà xinh, nhiều niềm vui bất ngờ và giữ trọn chuỗi lửa 🔥6 rực rỡ!' },
      { name: 'Đan Nguyễn', text: 'Chúc Đan Nguyễn Giáng Sinh an vui, học tập và công việc suôn sẻ, luôn giữ năng lượng tích cực và gặp thật nhiều điều tốt đẹp!' },
      { name: 'Thanh Huyền', text: 'Chúc Thanh Huyền Noel ấm áp bên gia đình và bạn bè, luôn vui vẻ, bình an và gặp nhiều may mắn trong cuộc sống!' },
      { name: 'Đào Phương Uyên', text: 'Chúc Đào Phương Uyên Giáng Sinh an lành, vạn điều như ý, 🔥6 luôn rực sáng và mỗi ngày đều ngập tràn tiếng cười!' },
      { name: 'Mingg Bo', text: 'Chúc Mingg Bo Noel thật chill, mọi dự định đều thành công và giữ vững phong độ của mình!' },
      { name: 'Trường An', text: 'Chúc Trường An một mùa Giáng Sinh bình an, dồi dào sức khỏe, gặp nhiều may mắn và có thật nhiều khoảnh khắc vui vẻ!' },
      { name: 'Before The Rain', text: 'Chúc Before The Rain Noel thật dịu êm nhưng vẫn tràn ngập niềm vui, luôn giữ cảm hứng sáng tạo và 🔥4 bền lâu!' },
      { name: 'Vũ Khánh Linhh', text: 'Chúc Vũ Khánh Linhh một mùa Giáng Sinh ngọt ngào, rạng rỡ, luôn gặp điều tốt lành và giữ 🔥6 bùng cháy!' },
      { name: 'Huỳnh Long Cường', text: 'Chúc Huỳnh Long Cường Noel mạnh khỏe, mọi dự định thuận lợi, thành công nối tiếp thành công và 🔥6 luôn vững vàng!' },
      { name: 'Huy Dương', text: 'Chúc Huy Dương mùa Giáng Sinh ấm áp, mọi việc hanh thông, 🔥5 rực sáng và luôn có nhiều niềm vui bên mọi người!' },
      { name: 'Bu Bu', text: 'Chúc Bu Bu Noel thật dễ thương, nhận được nhiều món quà bất ngờ, luôn vui vẻ và có một mùa lễ thật đáng nhớ!' },
      { name: 'Bun Sữa', text: 'Chúc Bun Sữa Noel ngọt ngào như ly sữa nóng, 🔥6 rực cháy, luôn bình an và gặp thật nhiều may mắn!' },
      { name: 'Duong Nguyen Ha Anh', text: 'Chúc Duong Nguyen Ha Anh Giáng Sinh an vui, luôn rạng rỡ, gặp nhiều điều may mắn và giữ lửa 🔥4 thật ấm áp!' },
      { name: 'Minh Quân', text: 'Chúc Minh Quân mùa Giáng Sinh nhiều sức khỏe, học tập và công việc ngày càng tiến bộ, luôn vui vẻ và tự tin!' },
      { name: 'Nguyên Thái', text: 'Chúc Nguyên Thái Noel an vui, có thật nhiều trải nghiệm thú vị, gặp nhiều may mắn và khởi đầu chuỗi lửa mới thật thuận lợi!' },
      { name: 'Cát Tường', text: 'Chúc Cát Tường đúng như tên gọi: luôn cát tường như ý, Giáng Sinh an lành, hạnh phúc và 🔥4 rực rỡ!' },
      { name: 'Mã Kim Phụng', text: 'Chúc Mã Kim Phụng một mùa Giáng Sinh thật rực rỡ, luôn tự tin, vui vẻ và gặp thật nhiều điều tốt lành!' },
      { name: 'Nguyễn Trúc', text: 'Chúc Nguyễn Trúc Noel ấm áp, nhiều tiếng cười, luôn bình an, gặp nhiều may mắn và giữ vững 🔥4 nhé!' },
      { name: 'Kỳ Duyên', text: 'Chúc Kỳ Duyên Giáng Sinh tràn đầy duyên lành, luôn hạnh phúc, bình an và đón nhận thật nhiều niềm vui bất ngờ!' },
      { name: 'Nguyễn Hồng Quân', text: 'Chúc Nguyễn Hồng Quân mùa Noel mạnh khỏe, vững vàng, gặp nhiều may mắn và gặt hái thêm thật nhiều thành công!' },
      { name: 'Vũ Xuân Trường', text: 'Chúc Vũ Xuân Trường một mùa Giáng Sinh an lành, thật nhiều sức khỏe, niềm vui và may mắn. Mong mọi dự định đều thuận lợi và mỗi ngày đều có thật nhiều điều đáng nhớ!' },
      { name: 'Nguyễn Thanh', text: 'Chúc Nguyễn Thanh một mùa Giáng Sinh an lành, luôn mạnh khỏe, vui vẻ, gặp nhiều may mắn và đạt được những điều mình mong muốn!' },
      { name: 'Thanh Bình', text: 'Chúc Thanh Bình một mùa Giáng Sinh bình an, ấm áp bên những người thân yêu, luôn vui vẻ và gặp thật nhiều điều tốt đẹp!' },
      { name: 'Đoàn Huỳnh M.Tiến', text: 'Chúc Đoàn Huỳnh M.Tiến một mùa Giáng Sinh an lành, nhiều sức khỏe, niềm vui và may mắn. Mong mọi dự định đều thuận lợi và thành công!' },
      { name: 'Kha Tu Vu', text: 'Chúc Kha Tu Vu Noel vui vẻ, bình an, luôn giữ tinh thần tích cực, gặp nhiều may mắn và 🔥4 luôn rực sáng!' },
      { name: 'Dạ Thảo', text: 'Chúc Dạ Thảo một mùa Giáng Sinh thật ấm áp, ngập tràn tiếng cười, luôn bình an và giữ chuỗi 🔥6 thật bền nhé!' },
      { name: 'Mỹ Anh', stats: '👑 • Lời chúc đặc biệt • 👑', text: '👑 LỜI CHÚC ĐẶC BIỆT VIP: Cảm ơn chị Mỹ Anh đã tài trợ nóng 200k cho tụi em có động lực làm web! Chúc chị Giáng Sinh đẹp rạng ngời, tiền vô như nước, vạn sự như ý và mãi là đại tỷ số 1 của box!', vip: true },
    ];
    const memberCount = document.getElementById('member-count');
    if (memberCount) memberCount.textContent = `${WISHES.length} thành viên • Kéo để xoay • Chạm quả châu để đọc` ;

    const treeGroup = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.48, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x3f2310, roughness: 0.9 })
    );
    trunk.position.y = 0.6;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.72, metalness: 0.05 });
    for (let t = 0; t < 7; t++) {
      const ratio = t / 6;
      const radius = 2.65 * (1 - ratio * 0.72);
      const height = 1.45 * (1 - ratio * 0.25);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 24), foliageMat);
      cone.position.y = 1.45 + t * 0.72;
      cone.castShadow = true;
      cone.receiveShadow = true;
      treeGroup.add(cone);
    }

    const tinselPoints = [];
    for (let i = 0; i <= 120; i++) {
      const p = i / 120;
      const angle = p * Math.PI * 10;
      const y = 1.2 + p * 5.2;
      const r = (2.6 * (1 - p * 0.74)) + 0.08;
      tinselPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const tinselMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tinselPoints), 140, 0.032, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
    );
    treeGroup.add(tinselMesh);

    const starMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.7, roughness: 0.2 })
    );
    starMesh.position.y = 6.95;
    treeGroup.add(starMesh);

    const ornaments = [];
    const orbPalette = [0xef4444, 0xf59e0b, 0x3b82f6, 0xec4899, 0xa855f7, 0x14b8a6];
    WISHES.forEach((wish, idx) => {
      const progress = idx / (WISHES.length - 1);
      const y = 1.55 + progress * 4.55;
      const treeRadiusAtY = Math.max(0.55, 2.55 * (1 - progress * 0.74));
      const angle = idx * 2.39996;
      const x = Math.cos(angle) * (treeRadiusAtY + 0.14);
      const z = Math.sin(angle) * (treeRadiusAtY + 0.14);
      const radius = wish.vip ? 0.42 : 0.26;
      const colorHex = wish.vip ? 0xfacc15 : orbPalette[idx % orbPalette.length];

      const orbMat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: wish.vip ? 0xd97706 : colorHex,
        emissiveIntensity: wish.vip ? 0.55 : 0.18,
        roughness: 0.12,
        metalness: 0.25,
        clearcoat: 1.0,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 20), orbMat);
      orb.position.set(x, y, z);
      orb.userData = { wish };
      treeGroup.add(orb);
      ornaments.push(orb);
    });

    [
      { pos: [1.3, 0.35, 1.1], size: [0.7, 0.7, 0.7], color: 0xdc2626 },
      { pos: [-1.4, 0.28, 1.0], size: [0.56, 0.56, 0.56], color: 0x2563eb },
      { pos: [0.2, 0.24, 1.75], size: [0.48, 0.48, 0.48], color: 0x9333ea },
    ].forEach((g) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(...g.size), new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.4 }));
      box.position.set(...g.pos);
      box.castShadow = true;
      const rV = new THREE.Mesh(new THREE.BoxGeometry(g.size[0] * 1.04, g.size[1] * 1.04, g.size[2] * 0.18), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 }));
      rV.position.copy(box.position);
      const rH = new THREE.Mesh(new THREE.BoxGeometry(g.size[0] * 0.18, g.size[1] * 1.04, g.size[2] * 1.04), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 }));
      rH.position.copy(box.position);
      treeGroup.add(box, rV, rH);
    });

    scene.add(treeGroup);

    const snowGeo = new THREE.BufferGeometry();
    const snowCount = 500;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 32;
      snowPos[i * 3 + 1] = Math.random() * 18;
      snowPos[i * 3 + 2] = -10 - Math.random() * 14;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.9 }));
    scene.add(snowPoints);

    const sparkleGeo = new THREE.BufferGeometry();
    const sparkleCount = 100;
    const sparklePositions = new Float32Array(sparkleCount * 3);
    for (let i = 0; i < sparkleCount; i++) {
      sparklePositions[i * 3] = (Math.random() - .5) * 12;
      sparklePositions[i * 3 + 1] = Math.random() * 8;
      sparklePositions[i * 3 + 2] = (Math.random() - .5) * 8;
    }
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    const sparklePoints = new THREE.Points(sparkleGeo, new THREE.PointsMaterial({ color: 0xfde68a, size: .055, transparent: true, opacity: .85 }));
    scene.add(sparklePoints);

    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 24), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    moon.position.set(2.5, 8.2, -18);
    scene.add(moon);

    const santaGroup = new THREE.Group();
    const redCoatMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
    const whiteFurMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });

    const sleighBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 0.85), redCoatMat);
    sleighBody.position.set(-0.6, 0.25, 0);
    const sleighTrim = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.9), goldMat);
    sleighTrim.position.set(-0.6, 0.48, 0);
    const runnerLeft = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.08), goldMat);
    runnerLeft.position.set(-0.55, -0.05, 0.36);
    const runnerRight = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.08), goldMat);
    runnerRight.position.set(-0.55, -0.05, -0.36);
    santaGroup.add(sleighBody, sleighTrim, runnerLeft, runnerRight);

    // Bao quà lớn phía sau ông già Noel.
    const sackMat = new THREE.MeshStandardMaterial({ color: 0x8b1e2d, roughness: 0.85 });
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), sackMat);
    sack.scale.set(1.0, 1.15, 0.82);
    sack.position.set(-1.05, 0.72, 0);
    santaGroup.add(sack);
    const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 18), goldMat);
    sackTie.position.set(-1.05, 1.08, 0);
    sackTie.rotation.x = Math.PI / 2;
    santaGroup.add(sackTie);

    const sleighGifts = [];
    const giftColors = [0x16a34a, 0xdc2626, 0x2563eb, 0xf59e0b, 0x9333ea];
    giftColors.forEach((color, i) => {
      const giftGroup = new THREE.Group();
      const giftMat = new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.26, 0.28), giftMat);
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xffe6a3, metalness: 0.55, roughness: 0.3 });
      const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.27, 0.29), ribbonMat);
      const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.27, 0.055), ribbonMat);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 12), ribbonMat);
      bow.position.y = 0.16;
      giftGroup.add(box, ribbonA, ribbonB, bow);
      giftGroup.position.set(-1.1 + (i % 3) * 0.28, 0.58 + Math.floor(i / 3) * 0.25, (i % 2 ? 0.20 : -0.20));
      santaGroup.add(giftGroup);
      sleighGifts.push(giftGroup);
    });

    const santaTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.62, 16), redCoatMat);
    santaTorso.position.set(-0.6, 0.78, 0);
    const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
    santaHead.position.set(-0.6, 1.24, 0);
    const santaBeard = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.36, 14), whiteFurMat);
    santaBeard.rotation.x = Math.PI;
    santaBeard.position.set(-0.52, 1.08, 0);
    const santaHat = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 16), redCoatMat);
    santaHat.position.set(-0.62, 1.62, 0);
    santaHat.rotation.z = 0.25;
    const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), whiteFurMat);
    hatPom.position.set(-0.75, 1.85, 0);
    const santaArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 10), redCoatMat);
    santaArm.position.set(-0.28, 0.92, 0.22);
    santaArm.rotation.z = -1.1;
    santaGroup.add(santaTorso, santaHead, santaBeard, santaHat, hatPom, santaArm);

    const deerGroup = new THREE.Group();
    deerGroup.position.set(1.65, 0.2, 0);
    const deerMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.75 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

    const deerTorso = new THREE.Group();
    const deerCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16), deerMat);
    deerCylinder.rotation.z = Math.PI / 2;
    const deerFrontCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), deerMat);
    deerFrontCap.position.x = 0.34;
    const deerBackCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), deerMat);
    deerBackCap.position.x = -0.34;
    deerTorso.add(deerCylinder, deerFrontCap, deerBackCap);
    deerTorso.position.set(0, 0.35, 0);
    deerGroup.add(deerTorso);

    const deerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.45, 12), deerMat);
    deerNeck.position.set(0.42, 0.62, 0);
    deerNeck.rotation.z = -0.55;
    const deerHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.26), deerMat);
    deerHead.position.set(0.66, 0.85, 0);
    const redNose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), new THREE.MeshStandardMaterial({ color: 0xff1e1e, emissive: 0xff0000, emissiveIntensity: 0.9 }));
    redNose.position.set(0.89, 0.86, 0);
    deerGroup.add(deerNeck, deerHead, redNose);

    [-1, 1].forEach((side) => {
      const mainAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.48, 8), antlerMat);
      mainAntler.position.set(0.56, 1.16, side * 0.14);
      mainAntler.rotation.z = 0.25;
      mainAntler.rotation.x = side * 0.3;
      const branchAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 8), antlerMat);
      branchAntler.position.set(0.66, 1.24, side * 0.22);
      branchAntler.rotation.z = -0.45;
      deerGroup.add(mainAntler, branchAntler);
    });

    const deerLegs = [];
    [[0.32, 0.02, 0.14], [0.32, 0.02, -0.14], [-0.32, 0.02, 0.14], [-0.32, 0.02, -0.14]].forEach(([lx, ly, lz], i) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.42, 10), deerMat);
      leg.position.set(lx, ly, lz);
      deerGroup.add(leg);
      deerLegs.push({ mesh: leg, phase: i * 1.1 });
    });

    const reinGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.22, 0.42, 0), new THREE.Vector3(1.55, 0.65, 0)]);
    santaGroup.add(deerGroup, new THREE.Line(reinGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 })));
    santaGroup.position.set(-12, 5.9, -4.8);
    scene.add(santaGroup);

    // Những hộp quà lần lượt rơi xuống từ xe trượt tuyết khi ông già Noel bay qua.
    const fallingGifts = [];
    const fallingGiftColors = [0xdc2626, 0x16a34a, 0x2563eb, 0xf59e0b];
    fallingGiftColors.forEach((color, i) => {
      const drop = new THREE.Group();
      const boxMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
      const goldRibbon = new THREE.MeshStandardMaterial({ color: 0xffe6a3, metalness: 0.4, roughness: 0.35 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.30, 0.30), boxMat);
      const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.31, 0.31), goldRibbon);
      const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.31, 0.06), goldRibbon);
      drop.add(box, ribbon1, ribbon2);
      drop.visible = false;
      scene.add(drop);
      fallingGifts.push({ mesh: drop, active: false, delay: i * 1.4, speed: 2.1 + i * 0.18, spin: 1.8 + i * 0.3 });
    });

    function createNameSprite(text, isVip) {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 84;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = isVip ? 'rgba(120, 53, 15, 0.92)' : 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = isVip ? '#facc15' : 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = isVip ? 5 : 3;
      ctx.beginPath();
      ctx.roundRect(10, 12, 340, 60, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isVip ? '#fef08a' : '#f8fafc';
      ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = isVip ? `👑 ${text}` : text;
      ctx.fillText(label.length > 18 ? label.slice(0, 17) + '…' : label, 180, 43);
      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sprite.scale.set(1.75, 0.42, 1);
      return sprite;
    }

    ornaments.forEach((orb) => {
      const { wish } = orb.userData;
      const labelSprite = createNameSprite(wish.name, Boolean(wish.vip));
      labelSprite.position.set(0, (wish.vip ? 0.44 : 0.32) + 0.34, 0);
      orb.add(labelSprite);
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const wishModal = document.getElementById('wish-modal');
    const wishName = document.getElementById('wish-name');
    const wishStats = document.getElementById('wish-stats');
    const wishText = document.getElementById('wish-text');
    const wishBadge = document.getElementById('wish-badge');

    function spawnConfetti() {
      const colors = ['#fbbf24', '#f43f5e', '#38bdf8', '#4ade80', '#c084fc'];
      for (let i = 0; i < 36; i++) {
        const el = document.createElement('div');
        el.className = 'confetti-piece';
        el.style.background = colors[i % colors.length];
        el.style.left = '50%';
        el.style.top = '50%';
        const angle = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * 220;
        el.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
        el.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2200);
      }
    }

    let currentWish = null;
    function focusWish(wish) {
      const orb = ornaments.find(item => item.userData.wish === wish);
      if (!orb) return;
      const worldPos = new THREE.Vector3();
      orb.getWorldPosition(worldPos);
      const direction = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z + 7.2);
      cameraTween = { position: direction, target: worldPos.clone() };
      controls.autoRotate = false;
    }

    function openWish(wish) {
      currentWish = wish;
      wishName.textContent = wish.name;
      wishStats.textContent = wish.stats || '';
      wishStats.hidden = !wish.stats;
      wishText.textContent = wish.text;
      wishBadge.textContent = '🎁 Lời Chúc Giáng Sinh';
      wishModal.classList.remove('hidden');
      spawnConfetti();
    }

    document.getElementById('close-modal').onclick = () => wishModal.classList.add('hidden');
    document.getElementById('focus-wish-btn').onclick = () => { if (currentWish) { wishModal.classList.add('hidden'); focusWish(currentWish); } };
    document.getElementById('next-wish-btn').onclick = () => {
      if (!currentWish) return;
      const index = WISHES.indexOf(currentWish);
      openWish(WISHES[(index + 1) % WISHES.length]);
    };
    document.getElementById('camera-home-btn').onclick = () => {
      cameraTween = { position: homeCameraPosition.clone(), target: homeCameraTarget.clone() };
    };
    wishModal.onclick = (e) => { if (e.target === wishModal) wishModal.classList.add('hidden'); };

    let pointerStart = null;
    renderer.domElement.addEventListener('pointerdown', event => { pointerStart = { x: event.clientX, y: event.clientY }; });
    renderer.domElement.addEventListener('pointerup', (event) => {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 9) { pointerStart = null; return; }
      pointerStart = null;
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(ornaments);
      if (hits.length > 0) openWish(hits[0].object.userData.wish);
    });

    const searchInput = document.getElementById('search-input');
    const searchResults = document.getElementById('search-results');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLocaleLowerCase('vi');
      searchResults.replaceChildren();
      if (!q) { searchResults.classList.add('hidden'); return; }
      const matches = WISHES.filter(w => w.name.toLocaleLowerCase('vi').includes(q));
      if (!matches.length) {
        const empty = document.createElement('div');
        empty.className = 'px-3 py-2 text-xs text-slate-400';
        empty.textContent = 'Không tìm thấy thành viên...';
        searchResults.appendChild(empty);
      } else {
        matches.forEach(wish => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-amber-500/20 text-white flex justify-between cursor-pointer';
          const label = document.createElement('span');
          label.textContent = `${wish.vip ? '👑 ' : ''}${wish.name}`;
          btn.appendChild(label);
          btn.addEventListener('click', () => {
            focusWish(wish);
            openWish(wish);
            searchResults.classList.add('hidden');
            searchInput.value = '';
          });
          searchResults.appendChild(btn);
        });
      }
      searchResults.classList.remove('hidden');
    });

    document.getElementById('enter-btn').onclick = () => {
      const overlay = document.getElementById('intro-overlay');
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 700);
      // Lần nhấn này là thao tác trực tiếp của người dùng, cho phép trình duyệt thử phát nhạc.
      startLastChristmas();
    };

    // Trình phát nhúng trực tiếp bản chính thức của Wham! trong website.
    // Dùng iframe trực tiếp thay cho YouTube IFrame API để giảm lỗi khởi tạo player.
    const musicButton = document.getElementById('music-btn');
    const musicPanel = document.getElementById('youtube-music-panel');
    const playerWrap = document.getElementById('youtube-player-wrap');
    const closeMusicPlayer = document.getElementById('close-music-player');
    const lastChristmasVideo = 'E8gmARGvPlI';
    let musicIsPlaying = false;

    function stopLastChristmas() {
      musicIsPlaying = false;
      playerWrap.replaceChildren();
      musicPanel.hidden = true;
      musicButton.textContent = '♫ Nhạc';
      musicButton.setAttribute('aria-pressed', 'false');
    }

    function startLastChristmas() {
      musicPanel.hidden = false;
      musicIsPlaying = true;
      musicButton.textContent = '♫ Tắt nhạc';
      musicButton.setAttribute('aria-pressed', 'true');
      playerWrap.replaceChildren();

      const frame = document.createElement('iframe');
      frame.title = 'Wham! - Last Christmas (Official Video)';
      frame.src = `https://www.youtube.com/embed/${lastChristmasVideo}?autoplay=1&playsinline=1&controls=1&rel=0&modestbranding=1`;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      frame.loading = 'eager';
      playerWrap.appendChild(frame);

      const hint = document.querySelector('.music-hint');
      if (hint) hint.textContent = 'Nếu video không tải được, hãy kiểm tra kết nối mạng hoặc mở bản chính thức bằng nút “Mở YouTube”.';
    }

    musicButton.onclick = function () {
      if (musicIsPlaying) stopLastChristmas();
      else startLastChristmas();
    };
    closeMusicPlayer.onclick = stopLastChristmas;

    let effectsEnabled = true;
    const effectsButton = document.getElementById('effects-btn');
    effectsButton.onclick = function () {
      effectsEnabled = !effectsEnabled;
      snowPoints.visible = effectsEnabled;
      sparklePoints.visible = effectsEnabled;
      this.textContent = effectsEnabled ? '✨ Hiệu ứng' : '◌ Hiệu ứng';
      this.setAttribute('aria-pressed', String(effectsEnabled));
    };

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      starMesh.rotation.y = t * 1.2;
      fireLight.intensity = 5.0 + Math.sin(t * 9) * 0.75;
      flames.forEach(f => {
        f.mesh.scale.y = 0.85 + Math.sin(t * 10 + f.phase) * 0.25;
        f.mesh.position.y = f.baseY + Math.sin(t * 8 + f.phase) * 0.05;
      });
      stockings.forEach(s => { s.mesh.rotation.z = Math.sin(t * 1.8 + s.phase) * 0.08; });
      if (effectsEnabled) {
        const pos = snowGeo.attributes.position.array;
        for (let i = 0; i < snowCount; i++) {
          pos[i * 3 + 1] -= 0.035;
          pos[i * 3] += Math.sin(t + i) * 0.0008;
          if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 16;
        }
        snowGeo.attributes.position.needsUpdate = true;
        sparklePoints.material.opacity = .45 + Math.sin(t * 2.5) * .3;
        ornaments.forEach((orb, i) => {
          const base = orb.userData.wish.vip ? 1 : 1;
          orb.scale.setScalar(base + Math.sin(t * 2.2 + i * .7) * (orb.userData.wish.vip ? .055 : .018));
        });
      }
      if (cameraTween) {
        camera.position.lerp(cameraTween.position, .075);
        controls.target.lerp(cameraTween.target, .075);
        if (camera.position.distanceTo(cameraTween.position) < .035 && controls.target.distanceTo(cameraTween.target) < .035) cameraTween = null;
      }
      // Ông già Noel bay theo quỹ đạo elip bên trong căn phòng,
      // vòng quanh cây thông thay vì đi xuyên qua hai bức tường.
      const orbitAngle = t * 0.24;
      const orbitRadiusX = 7.7;
      const orbitRadiusZ = 3.7;
      santaGroup.position.set(
        Math.cos(orbitAngle) * orbitRadiusX,
        5.75 + Math.sin(orbitAngle * 2) * 0.28,
        -1.0 + Math.sin(orbitAngle) * orbitRadiusZ
      );
      // Xoay xe theo hướng bay để tuần lộc luôn hướng theo đường vòng.
      santaGroup.rotation.set(
        Math.sin(orbitAngle * 2) * 0.025,
        orbitAngle + Math.PI / 2,
        Math.sin(orbitAngle * 2.5) * 0.018
      );

      fallingGifts.forEach((gift, i) => {
        const cycle = (t * 0.34 + gift.delay * 0.18) % 10.5;
        if (cycle < 0.14 && !gift.active) {
          gift.active = true;
          gift.mesh.visible = true;
          gift.mesh.position.set(
            santaGroup.position.x + Math.cos(orbitAngle) * 0.25,
            santaGroup.position.y - 0.55,
            santaGroup.position.z + Math.sin(orbitAngle) * 0.25
          );
          gift.mesh.rotation.set(0, Math.random() * 2, 0);
        }
        if (gift.active) {
          gift.mesh.position.y -= gift.speed * 0.016;
          gift.mesh.rotation.x += 0.018 * gift.spin;
          gift.mesh.rotation.y += 0.022 * gift.spin;
          if (gift.mesh.position.y < 0.12) {
            gift.active = false;
            gift.mesh.visible = false;
          }
        }
      });
      deerLegs.forEach((dl) => { dl.mesh.rotation.z = Math.sin(t * 9 + dl.phase) * 0.45; });
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 2));
      if (window.innerWidth < 640 && !cameraTween) {
        homeCameraPosition.set(0, 4.1, 13.2);
      } else if (window.innerWidth >= 640) {
        homeCameraPosition.set(0, 3.6, 10.5);
      }
    });
