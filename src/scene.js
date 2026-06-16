import * as THREE from 'three';

export class SanctuaryScene {
  constructor() {
    this.canvas = document.getElementById('three-canvas');
    this.container = document.getElementById('scroll-container');
    
    // Core components
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    
    // Environment & lights
    this.sky = null;
    this.sun = null;
    this.ambientLight = null;
    this.uplights = [];
    
    // Animated meshes
    this.water = null;
    this.foliage = [];
    this.dustParticles = null;
    this.petals = [];
    
    // Interactive Hotspots
    this.hotspots = [];
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredHotspot = null;
    
    // Camera Splines
    this.cameraCurve = null;
    this.lookAtCurve = null;
    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    
    // Interaction stats
    this.mouseParallax = { x: 0, y: 0 };
    this.targetMouseParallax = { x: 0, y: 0 };
    
    // Animation clock
    this.clock = new THREE.Clock();
    
    // Initialize
    this.init();
  }
  
  init() {
    // 1. Setup Scene, Camera, Renderer
    this.scene = new THREE.Scene();
    
    // Dense fog that will change color/density on scroll
    this.scene.fog = new THREE.FogExp2(0x1a1c23, 0.015);
    
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    
    // 2. Build World Elements
    this.createSky();
    this.createLights();
    this.createLandscape();
    this.createArchitecture();
    this.createInfinityPool();
    this.createFoliage();
    this.createAtmosphere();
    this.createHotspots();
    
    // 3. Define Camera Paths
    this.setupCameraSplines();
    
    // 4. Bind Event Listeners
    window.addEventListener('resize', this.onWindowResize.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));
    window.addEventListener('click', this.onClick.bind(this));
    
    // Start loop
    this.animate();
  }
  
  // Sky Shader for custom color interpolation on scroll
  createSky() {
    const skyGeo = new THREE.SphereGeometry(400, 32, 15);
    
    const vertexShader = `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    
    const fragmentShader = `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `;
    
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x0a0c14) },
      bottomColor: { value: new THREE.Color(0x1e121e) },
      offset: { value: 33 },
      exponent: { value: 0.6 }
    };
    
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: this.skyUniforms,
      side: THREE.BackSide
    });
    
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.sky);
  }
  
  createLights() {
    // Ambient Light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.15);
    this.scene.add(this.ambientLight);
    
    // Directional Sun Light
    this.sun = new THREE.DirectionalLight(0xffe6c2, 1.2);
    this.sun.position.set(120, 60, -100);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width = 2048;
    this.sun.shadow.mapSize.height = 2048;
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 400;
    const d = 100;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    
    // Subtle sunset glow point light
    this.sunsetGlow = new THREE.PointLight(0xff4500, 2.0, 300);
    this.sunsetGlow.position.set(0, 5, -150);
    this.scene.add(this.sunsetGlow);
    
    // Architectural lights (Uplights)
    // We will place these inside pillars and arches later.
  }
  
  createLandscape() {
    // Procedural rolling background hills
    const hillGeo = new THREE.PlaneGeometry(600, 600, 64, 64);
    
    // Displace vertices to make beautiful low-poly surreal mountains
    const posAttr = hillGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      
      // Multi-layered noise using trig functions
      let z = Math.sin(x * 0.01) * Math.cos(y * 0.01) * 35;
      z += Math.sin(x * 0.03 + 2.0) * Math.sin(y * 0.03) * 12;
      z += Math.cos(x * 0.005) * 20; // broad valleys
      
      // Flatten core sanctuary center (around x: -50 to 50, y: -50 to 50)
      const distFromCenter = Math.sqrt(x*x + y*y);
      if (distFromCenter < 120) {
        const factor = THREE.MathUtils.smoothstep(distFromCenter / 120, 0.2, 1.0);
        z = z * factor - (1.0 - factor) * 8; // Dip center area slightly
      }
      
      posAttr.setZ(i, z);
    }
    hillGeo.computeVertexNormals();
    
    // Stylized flat shaded material for surreal architectural renderings
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x242830,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true
    });
    
    const hills = new THREE.Mesh(hillGeo, hillMat);
    hills.rotation.x = -Math.PI / 2;
    hills.position.y = -10;
    hills.receiveShadow = true;
    this.scene.add(hills);
    
    // Distinct sunset peaks in the far distance
    const peakGeo = new THREE.ConeGeometry(80, 150, 4);
    const peakMat = new THREE.MeshStandardMaterial({
      color: 0x191c22,
      roughness: 0.95,
      flatShading: true
    });
    
    const peak1 = new THREE.Mesh(peakGeo, peakMat);
    peak1.position.set(-180, 40, -280);
    peak1.rotation.y = Math.PI / 4;
    this.scene.add(peak1);
    
    const peak2 = new THREE.Mesh(peakGeo, peakMat);
    peak2.position.set(120, 30, -320);
    peak2.scale.set(0.8, 0.7, 0.8);
    peak2.rotation.y = Math.PI / 6;
    this.scene.add(peak2);
  }
  
  createArchitecture() {
    this.archGroup = new THREE.Group();
    this.scene.add(this.archGroup);
    
    // Materials
    const travertineMat = new THREE.MeshStandardMaterial({
      color: 0xded8cc, // warm beige sandstone
      roughness: 0.7,
      metalness: 0.1
    });
    
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x6e7178, // cool concrete grey
      roughness: 0.85,
      metalness: 0.05
    });
    
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc5a880, // metallic soft gold
      roughness: 0.25,
      metalness: 0.85
    });
    
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.9,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x16181b, // basalt dark stone
      roughness: 0.9,
      metalness: 0.2
    });

    // --- SECTION 1: Grand Entrance Archway ---
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(4, 25, 4), concreteMat);
    leftPillar.position.set(-10, 10, 0);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;
    this.archGroup.add(leftPillar);
    
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(4, 25, 4), concreteMat);
    rightPillar.position.set(10, 10, 0);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;
    this.archGroup.add(rightPillar);
    
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(24, 4, 4), concreteMat);
    archHeader.position.set(0, 24.5, 0);
    archHeader.castShadow = true;
    archHeader.receiveShadow = true;
    this.archGroup.add(archHeader);
    
    // Floating entrance path blocks
    for(let i=0; i<6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(8, 0.8, 4), travertineMat);
      step.position.set(0, 0.4 - (i*0.4), 8 + (i * 4.5));
      step.castShadow = true;
      step.receiveShadow = true;
      this.archGroup.add(step);
    }

    // --- SECTION 2: The Living Pavilions ---
    // Platforms floating on the landscape
    const pavilionBase = new THREE.Mesh(new THREE.BoxGeometry(32, 1.5, 40), travertineMat);
    pavilionBase.position.set(0, -0.75, -25);
    pavilionBase.receiveShadow = true;
    this.archGroup.add(pavilionBase);
    
    // Concrete roof cantilevered
    const pavilionRoof = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 42), concreteMat);
    pavilionRoof.position.set(0, 16, -25);
    pavilionRoof.castShadow = true;
    this.archGroup.add(pavilionRoof);
    
    // Slender golden columns framing the view
    const columnGeo = new THREE.CylinderGeometry(0.3, 0.3, 16.0, 12);
    for (let x of [-15, -8, 8, 15]) {
      for (let z of [-42, -25, -8]) {
        // Skip some to look irregular/asymmetrical
        if (x === -8 && z === -25) continue;
        if (x === 8 && z === -8) continue;
        
        const col = new THREE.Mesh(columnGeo, goldMat);
        col.position.set(x, 8, z - 25);
        col.castShadow = true;
        col.receiveShadow = true;
        this.archGroup.add(col);
      }
    }
    
    // Glass divider wall
    const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), glassMat);
    glassWall.position.set(0, 8, -28);
    this.archGroup.add(glassWall);

    // --- SECTION 3: Sunset Deck & Infinity Pool Platform ---
    // Floating water deck, level with the water
    const deckBase = new THREE.Mesh(new THREE.BoxGeometry(45, 2, 45), travertineMat);
    deckBase.position.set(0, -2, -75);
    deckBase.receiveShadow = true;
    this.archGroup.add(deckBase);
    
    // Modern cantilevered glass deck wall
    const poolRailing = new THREE.Mesh(new THREE.BoxGeometry(45, 1.2, 0.4), glassMat);
    poolRailing.position.set(0, 0.6, -53);
    this.archGroup.add(poolRailing);

    // --- SECTION 4: Subterranean Basalt Spa Cave ---
    // Dark rocks and arches in the corner
    this.spaGroup = new THREE.Group();
    this.spaGroup.position.set(-35, -5, -85);
    this.scene.add(this.spaGroup);
    
    const cavePillarL = new THREE.Mesh(new THREE.BoxGeometry(10, 20, 10), darkStoneMat);
    cavePillarL.position.set(-6, 8, 0);
    cavePillarL.castShadow = true;
    cavePillarL.receiveShadow = true;
    this.spaGroup.add(cavePillarL);
    
    const cavePillarR = new THREE.Mesh(new THREE.BoxGeometry(10, 20, 10), darkStoneMat);
    cavePillarR.position.set(12, 8, -4);
    cavePillarR.castShadow = true;
    cavePillarR.receiveShadow = true;
    this.spaGroup.add(cavePillarR);
    
    const caveRoof = new THREE.Mesh(new THREE.BoxGeometry(30, 4, 25), darkStoneMat);
    caveRoof.position.set(3, 19, -2);
    caveRoof.castShadow = true;
    this.spaGroup.add(caveRoof);
    
    // Steaming spa pool inside cave
    const spaWaterGeo = new THREE.BoxGeometry(16, 0.2, 16);
    const spaWaterMat = new THREE.MeshStandardMaterial({
      color: 0x0fa89b, // glowing turquoise
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.8
    });
    this.spaWater = new THREE.Mesh(spaWaterGeo, spaWaterMat);
    this.spaWater.position.set(3, 0.1, -2);
    this.spaGroup.add(this.spaWater);
    
    // Spa warm uplights
    const spaLight = new THREE.PointLight(0x0fa89b, 2.5, 30);
    spaLight.position.set(3, 2, -2);
    this.spaGroup.add(spaLight);

    // --- SECTION 5: The Celestial Observatory ---
    // High tower floating at the back right
    this.observatoryGroup = new THREE.Group();
    this.observatoryGroup.position.set(30, 20, -100);
    this.scene.add(this.observatoryGroup);
    
    const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 30, 8), concreteMat);
    towerShaft.position.set(0, -10, 0);
    towerShaft.castShadow = true;
    towerShaft.receiveShadow = true;
    this.observatoryGroup.add(towerShaft);
    
    const platformBase = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.5, 8), darkStoneMat);
    platformBase.position.set(0, 5, 0);
    platformBase.receiveShadow = true;
    platformBase.castShadow = true;
    this.observatoryGroup.add(platformBase);
    
    // Glass dome
    const domeGeo = new THREE.SphereGeometry(7.8, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, glassMat);
    dome.position.set(0, 5.75, 0);
    this.observatoryGroup.add(dome);
    
    // Glowing bed inside dome
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.8, 5), travertineMat);
    bed.position.set(0, 6.15, 0.5);
    this.observatoryGroup.add(bed);
    
    // Soft star glow inside observatory
    const domeLight = new THREE.PointLight(0xffd700, 1.5, 15);
    domeLight.position.set(0, 8, 0);
    this.observatoryGroup.add(domeLight);
  }
  
  createInfinityPool() {
    // Water surface plane
    const waterGeo = new THREE.PlaneGeometry(38, 38, 32, 32);
    
    // Standard reflective material, animated dynamically in render loop
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x142834, // deep luxury turquoise-blue
      roughness: 0.15,
      metalness: 0.85,
      transparent: true,
      opacity: 0.85,
      flatShading: true // styled water look
    });
    
    this.water = new THREE.Mesh(waterGeo, this.waterMat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, -1.05, -75);
    this.water.receiveShadow = true;
    this.scene.add(this.water);
  }
  
  createFoliage() {
    // Programmatic generation of stylized architectural palm trees
    const leafGeo = new THREE.BoxGeometry(0.8, 0.1, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d3830, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x243228, roughness: 0.8, flatShading: true });
    
    const createPalm = (x, z, scale = 1.0) => {
      const palmGroup = new THREE.Group();
      palmGroup.position.set(x, -1.0, z);
      palmGroup.scale.set(scale, scale, scale);
      
      // Curved Trunk
      const trunkSegments = 6;
      let lastPos = new THREE.Vector3(0, 0, 0);
      for(let i=0; i<trunkSegments; i++) {
        const h = 2.5;
        const segmentGeo = new THREE.CylinderGeometry(0.4 - (i*0.04), 0.45 - (i*0.04), h, 6);
        const segment = new THREE.Mesh(segmentGeo, trunkMat);
        segment.castShadow = true;
        segment.receiveShadow = true;
        
        // Pivot point at the bottom of segment
        segment.position.y = h / 2;
        const pivot = new THREE.Group();
        pivot.position.copy(lastPos);
        
        // Curve the trunk outwards slightly
        pivot.rotation.z = 0.08 * i;
        pivot.rotation.x = 0.04 * i;
        
        pivot.add(segment);
        palmGroup.add(pivot);
        
        lastPos = new THREE.Vector3(0, h, 0).applyMatrix4(pivot.matrix);
      }
      
      // Crown of Leaves
      const crown = new THREE.Group();
      crown.position.copy(lastPos);
      
      const numLeaves = 12;
      for (let i = 0; i < numLeaves; i++) {
        const leafPivot = new THREE.Group();
        leafPivot.rotation.y = (i / numLeaves) * Math.PI * 2;
        
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.z = 3.2; // Offset center
        leaf.rotation.x = -0.3; // Angle downwards
        leaf.castShadow = true;
        
        leafPivot.add(leaf);
        crown.add(leafPivot);
        
        // Save leaves for wind sway animation
        this.foliage.push({
          mesh: leaf,
          baseRotation: -0.3,
          speed: 1.0 + Math.random() * 0.5,
          offset: Math.random() * Math.PI * 2
        });
      }
      
      palmGroup.add(crown);
      this.scene.add(palmGroup);
    };
    
    // Plant palms around pavilion and deck
    createPalm(-18, -15, 1.2);
    createPalm(18, -17, 1.1);
    createPalm(-22, -45, 1.3);
    createPalm(22, -48, 1.0);
    createPalm(15, -78, 1.2); // near deck
  }
  
  createAtmosphere() {
    // 1. Cinematic Light Dust
    const dustCount = 600;
    const dustGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(dustCount * 3);
    const dustSpeeds = [];
    
    for(let i=0; i<dustCount * 3; i+=3) {
      // Spread in a large bounding area around active spaces
      positions[i] = (Math.random() - 0.5) * 120;
      positions[i+1] = Math.random() * 35;
      positions[i+2] = (Math.random() - 0.5) * 150 - 40;
      
      dustSpeeds.push({
        y: 0.05 + Math.random() * 0.08,
        xAngle: Math.random() * Math.PI * 2,
        xSpeed: 0.1 + Math.random() * 0.2,
        zAngle: Math.random() * Math.PI * 2,
        zSpeed: 0.1 + Math.random() * 0.2
      });
    }
    
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    // Ethereal circular glowing points
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16;
    pCanvas.height = 16;
    const pCtx = pCanvas.getContext('2d');
    const grad = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 245, 220, 1)');
    grad.addColorStop(0.3, 'rgba(255, 230, 180, 0.6)');
    grad.addColorStop(1, 'rgba(255, 230, 180, 0)');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 16, 16);
    
    const pTexture = new THREE.CanvasTexture(pCanvas);
    
    const dustMat = new THREE.PointsMaterial({
      size: 0.5,
      map: pTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75
    });
    
    this.dustParticles = new THREE.Points(dustGeo, dustMat);
    this.dustSpeeds = dustSpeeds;
    this.scene.add(this.dustParticles);
    
    // 2. Falling Flower Petals
    const petalGeo = new THREE.PlaneGeometry(0.3, 0.4);
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffccd5, // Soft pink petals
      roughness: 0.6,
      side: THREE.DoubleSide
    });
    
    const petalCount = 80;
    for(let i=0; i<petalCount; i++) {
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(
        (Math.random() - 0.5) * 80,
        15 + Math.random() * 15,
        (Math.random() - 0.5) * 120 - 30
      );
      petal.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      this.scene.add(petal);
      
      this.petals.push({
        mesh: petal,
        speedY: 0.8 + Math.random() * 1.2,
        speedX: 0.2 + Math.random() * 0.4,
        speedZ: 0.2 + Math.random() * 0.4,
        rotSpeedX: 0.5 + Math.random() * 1.5,
        rotSpeedY: 0.5 + Math.random() * 1.5,
        rotSpeedZ: 0.2 + Math.random() * 0.8,
        swayOffset: Math.random() * Math.PI * 2
      });
    }
  }
  
  createHotspots() {
    // Interactive 3D orbital markers (pulsing glowing halos)
    const hotGeo = new THREE.RingGeometry(0.6, 0.8, 16);
    const hotCoreGeo = new THREE.SphereGeometry(0.25, 8, 8);
    
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.9
    });
    
    const createHotspot = (id, x, y, z, label, title, desc, img = null) => {
      const hotspot = new THREE.Group();
      hotspot.position.set(x, y, z);
      
      const ring = new THREE.Mesh(hotGeo, ringMat.clone());
      const core = new THREE.Mesh(hotCoreGeo, coreMat.clone());
      
      hotspot.add(ring);
      hotspot.add(core);
      
      hotspot.userData = {
        id: id,
        label: label,
        title: title,
        desc: desc,
        img: img,
        ringMesh: ring,
        coreMesh: core,
        baseScale: 1.0,
        pulseSpeed: 3.5 + Math.random() * 1.0
      };
      
      this.hotspots.push(hotspot);
      this.scene.add(hotspot);
    };
    
    // Add architectural detail hotspots
    createHotspot(
      'entrance-steps', 0, 1.5, 12, 
      'Physical Presence', 
      'Floating Travertine Steps', 
      'Suspended basalt steps hover over the reflecting pond, encouraging slow, mindful footsteps as you enter the estate.',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
    );
    
    createHotspot(
      'pavilion-glass', 0, 6, -26, 
      'Architectural Frame', 
      'Pure Glass Dividers', 
      'Vitreous panels with high refraction indexes offer shelter without interrupting the spatial continuity of the villa.',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80'
    );
    
    createHotspot(
      'pool-water', 10, -0.5, -70, 
      'Horizon Spa', 
      'Heated Infinity Deck', 
      'Seamlessly blended with the high valley winds, the pool holds a constant thermal temperature of 36°C, reflecting sunset gradients.',
      'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80'
    );
    
    createHotspot(
      'spa-bath', -31, -2, -87, 
      'Geothermal Therapy', 
      'Obsidian Cavern Hot Springs', 
      'Subterranean baths hollowed directly from local basalt, fed by raw hot mineral springs rich in trace sulfur and silica.',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
    );
    
    createHotspot(
      'observatory-bed', 30, 27.5, -99, 
      'Celestial Vault', 
      'Zenith Glass Observatory', 
      'Float on custom cashmere sheets under a double-layered vacuum glass sphere, providing clear stargazing with zero reflection.',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80'
    );
  }
  
  setupCameraSplines() {
    // --- 1. Camera Position Spline ---
    // Smooth path linking the sections together
    this.cameraCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 7.5, 30),     // Section 1: Hero entrance
      new THREE.Vector3(0, 5.5, 10),     // Section 2: Moving close to gateway
      new THREE.Vector3(0, 4.0, -18),     // Section 3: Floating into Living space
      new THREE.Vector3(12, 1.2, -56),    // Section 4: Low floating over pool deck
      new THREE.Vector3(-22, -1.0, -82),  // Section 5: Dropping inside the dark Spa cave
      new THREE.Vector3(26, 25.5, -84),   // Section 6: Gliding up to high glass Observatory
      new THREE.Vector3(0, 16.5, -35)     // Final overview path for booking panel
    ]);
    
    // --- 2. Camera LookAt Target Spline ---
    // Controls what the camera is tracking at each section
    this.lookAtCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 8.5, 0),       // Look at entrance archway
      new THREE.Vector3(0, 7.0, -10),     // Look deeper into pavilion
      new THREE.Vector3(0, 4.0, -35),     // Look towards the back scenery
      new THREE.Vector3(-5, 0.5, -80),    // Look towards pool water & sunset
      new THREE.Vector3(-35, -2.0, -89),  // Look inside dark geothermal spa
      new THREE.Vector3(30, 26.5, -99),   // Look at sky / bed inside dome
      new THREE.Vector3(0, 2.0, -80)      // Final wide landscape gaze
    ]);
  }
  
  updateScrollProgress(scrollPercent) {
    // Map scroll percentage (0 - 1) to spline progress
    this.targetScrollProgress = scrollPercent;
  }
  
  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  onMouseMove(event) {
    // Standard normalized coordinates (-1 to 1) for raycasting and parallax
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    // Smooth mouse parallax target offset
    this.targetMouseParallax.x = this.mouse.x * 1.5;
    this.targetMouseParallax.y = this.mouse.y * 1.0;
  }
  
  onClick() {
    // Raycast on hotspots
    if (this.hoveredHotspot) {
      this.openHotspotModal(this.hoveredHotspot.userData);
    }
  }
  
  openHotspotModal(data) {
    const modal = document.getElementById('hotspot-modal');
    const backdrop = document.getElementById('modal-backdrop');
    
    document.getElementById('modal-tag').textContent = data.label;
    document.getElementById('modal-title').textContent = data.title;
    document.getElementById('modal-desc').textContent = data.desc;
    
    const modalImg = document.getElementById('modal-image');
    if (data.img) {
      modalImg.src = data.img;
      modalImg.style.display = 'block';
    } else {
      modalImg.style.display = 'none';
    }
    
    modal.classList.add('active');
    backdrop.classList.add('active');
  }
  
  closeHotspotModal() {
    document.getElementById('hotspot-modal').classList.remove('active');
    document.getElementById('modal-backdrop').classList.remove('active');
  }
  
  // Dynamic day/night environments based on scroll progress (0.0 - 1.0)
  updateEnvironment(t, delta) {
    // Shifting color matrices
    let top, bottom, fogCol, fogDens, sunCol, sunIntensity, sunY;
    
    if (t < 0.2) {
      // 1. Dawn / Ethereal Gateway: Blue-violet to soft amber, mist
      const f = t / 0.2;
      top = new THREE.Color().lerpColors(new THREE.Color(0x0e111a), new THREE.Color(0x1a2135), f);
      bottom = new THREE.Color().lerpColors(new THREE.Color(0x180b18), new THREE.Color(0xded8cc), f);
      fogCol = bottom;
      fogDens = 0.015 - (f * 0.005); // clear up slightly
      sunCol = new THREE.Color(0xffe0b3);
      sunIntensity = 0.6 + (f * 0.6);
      sunY = 25 + (f * 35);
    } 
    else if (t < 0.45) {
      // 2. Crisp Daylight / Living Pavilion: Sky blue to clean white
      const f = (t - 0.2) / 0.25;
      top = new THREE.Color().lerpColors(new THREE.Color(0x1a2135), new THREE.Color(0x406085), f);
      bottom = new THREE.Color().lerpColors(new THREE.Color(0xded8cc), new THREE.Color(0xeff4f7), f);
      fogCol = bottom;
      fogDens = 0.010 - (f * 0.002);
      sunCol = new THREE.Color(0xffffff);
      sunIntensity = 1.2;
      sunY = 60 + (f * 20);
    } 
    else if (t < 0.65) {
      // 3. Sunset / Pool Deck: Fiery red/orange sunset
      const f = (t - 0.45) / 0.20;
      top = new THREE.Color().lerpColors(new THREE.Color(0x406085), new THREE.Color(0x21102e), f);
      bottom = new THREE.Color().lerpColors(new THREE.Color(0xeff4f7), new THREE.Color(0xff4a1c), f);
      fogCol = bottom;
      fogDens = 0.008 + (f * 0.007); // sunset haze
      sunCol = new THREE.Color(0xff5722);
      sunIntensity = 1.2 - (f * 0.8);
      sunY = 80 - (f * 85); // descending sun
    }
    else if (t < 0.8) {
      // 4. Subterranean Spa: Deep charcoal basalt, glowing hot springs
      const f = (t - 0.65) / 0.15;
      top = new THREE.Color().lerpColors(new THREE.Color(0x21102e), new THREE.Color(0x050508), f);
      bottom = new THREE.Color().lerpColors(new THREE.Color(0xff4a1c), new THREE.Color(0x0a0c10), f);
      fogCol = new THREE.Color(0x08090d);
      fogDens = 0.015 + (f * 0.015); // steam mist
      sunCol = new THREE.Color(0x0fa89b); // ambient pool lighting
      sunIntensity = 0.1;
      sunY = -5;
    }
    else {
      // 5. Celestial Midnight & Booking: Deep space indigo, sparkling stars
      const f = (t - 0.8) / 0.2;
      top = new THREE.Color().lerpColors(new THREE.Color(0x050508), new THREE.Color(0x04050d), f);
      bottom = new THREE.Color().lerpColors(new THREE.Color(0x0a0c10), new THREE.Color(0x080d1a), f);
      fogCol = bottom;
      fogDens = 0.030 - (f * 0.018); // clear sky to stargaze
      sunCol = new THREE.Color(0xb5cfff); // soft moonlight
      sunIntensity = 0.3;
      sunY = 45;
    }
    
    // Apply updates to sky and scene
    this.skyUniforms.topColor.value.copy(top);
    this.skyUniforms.bottomColor.value.copy(bottom);
    this.scene.fog.color.copy(fogCol);
    this.scene.fog.density = fogDens;
    
    this.sun.color.copy(sunCol);
    this.sun.intensity = sunIntensity;
    this.sun.position.y = sunY;
    
    // Fade background music if in cavern versus open observatory
    const audio = document.getElementById('ambient-audio');
    if (audio && !audio.paused) {
      // Cave dampens high tones, we simulate this by raising volume in observatory and softening in cave
      if (t >= 0.65 && t < 0.8) {
        audio.volume = THREE.MathUtils.lerp(audio.volume, 0.25, 0.1);
      } else {
        audio.volume = THREE.MathUtils.lerp(audio.volume, 0.45, 0.1);
      }
    }
  }
  
  animate() {
    requestAnimationFrame(this.animate.bind(this));
    
    const delta = this.clock.getDelta();
    const time = this.clock.getElapsedTime();
    
    // 1. Smooth Scroll Interpolation (damping camera inertia)
    this.scrollProgress = THREE.MathUtils.lerp(this.scrollProgress, this.targetScrollProgress, 0.05);
    
    // 2. Smooth Mouse Parallax
    this.mouseParallax.x = THREE.MathUtils.lerp(this.mouseParallax.x, this.targetMouseParallax.x, 0.08);
    this.mouseParallax.y = THREE.MathUtils.lerp(this.mouseParallax.y, this.targetMouseParallax.y, 0.08);
    
    // 3. Update Camera Spline Coordinates
    if (this.cameraCurve && this.lookAtCurve) {
      const position = this.cameraCurve.getPointAt(this.scrollProgress);
      const lookAt = this.lookAtCurve.getPointAt(this.scrollProgress);
      
      // Inject subtle mouse parallax into camera position (floating/breathing effect)
      const offsetCamera = position.clone().add(new THREE.Vector3(
        this.mouseParallax.x * 1.5,
        this.mouseParallax.y * 1.0,
        0
      ));
      
      this.camera.position.copy(offsetCamera);
      this.camera.lookAt(lookAt);
    }
    
    // 4. Update Environmental cycles based on scroll
    this.updateEnvironment(this.scrollProgress, delta);
    
    // 5. Sway Tropical Foliage (Wind displacement simulator)
    this.foliage.forEach(item => {
      const sway = Math.sin(time * item.speed + item.offset) * 0.06;
      item.mesh.rotation.x = item.baseRotation + sway;
      item.mesh.rotation.y = sway * 0.5;
    });
    
    // 6. Water Ripple Shader/Geometry Animation
    if (this.water) {
      const posAttr = this.water.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const u = posAttr.getX(i);
        const v = posAttr.getY(i);
        // Multi-directional ripple waves
        let z = Math.sin(u * 0.45 + time * 1.6) * Math.cos(v * 0.45 + time * 1.2) * 0.12;
        z += Math.sin(u * 0.15 - time * 0.8) * 0.1;
        posAttr.setZ(i, z);
      }
      posAttr.needsUpdate = true;
      this.water.geometry.computeVertexNormals();
      
      // Gently sway the spa turquoise pool too
      if(this.spaWater) {
        this.spaWater.position.y = 0.1 + Math.sin(time * 1.0) * 0.04;
      }
    }
    
    // 7. Atmospheric Particle Dust Swirl
    if (this.dustParticles) {
      const positions = this.dustParticles.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        const idx = i / 3;
        const speed = this.dustSpeeds[idx];
        
        // Rise and sway
        positions[i+1] += speed.y; // Rise Y
        
        // Reset dust at top or bottom boundaries
        if (positions[i+1] > 45) {
          positions[i+1] = 0;
        }
        
        // Sine wave horizontal drift
        speed.xAngle += delta * speed.xSpeed;
        speed.zAngle += delta * speed.zSpeed;
        positions[i] += Math.sin(speed.xAngle) * 0.02;
        positions[i+2] += Math.cos(speed.zAngle) * 0.02;
      }
      this.dustParticles.geometry.attributes.position.needsUpdate = true;
    }
    
    // 8. Sway and Rotate Drifting Flower Petals
    this.petals.forEach(petal => {
      petal.mesh.position.y -= petal.speedY * delta;
      
      // Wind drift sway
      petal.swayOffset += delta * 1.2;
      petal.mesh.position.x += Math.sin(petal.swayOffset) * petal.speedX * delta;
      petal.mesh.position.z += Math.cos(petal.swayOffset) * petal.speedZ * delta;
      
      // Multi-axis rotation
      petal.mesh.rotation.x += petal.rotSpeedX * delta;
      petal.mesh.rotation.y += petal.rotSpeedY * delta;
      petal.mesh.rotation.z += petal.rotSpeedZ * delta;
      
      // Reset when they hit the floor
      if (petal.mesh.position.y < -5) {
        petal.mesh.position.y = 25 + Math.random() * 10;
        petal.mesh.position.x = (Math.random() - 0.5) * 80;
        petal.mesh.position.z = (Math.random() - 0.5) * 120 - 30;
      }
    });
    
    // 9. Pulsate and Face Camera (Billboarding) for Hotspots
    this.hotspots.forEach(hot => {
      const ring = hot.userData.ringMesh;
      const pulse = 1.0 + Math.sin(time * hot.userData.pulseSpeed) * 0.12;
      ring.scale.set(pulse, pulse, pulse);
      
      // Slowly rotate the hotspots ring
      ring.rotation.z += 0.01;
      
      // Make hotspots look towards the camera (billboard)
      hot.lookAt(this.camera.position);
    });
    
    // 10. Raycast intersections for Hover details
    this.raycastHotspots();
    
    this.renderer.render(this.scene, this.camera);
  }
  
  raycastHotspots() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Collect all hotspot groups
    const intersects = this.raycaster.intersectObjects(this.hotspots, true);
    
    if (intersects.length > 0) {
      // Find the root hotspot group that has userData
      let current = intersects[0].object;
      while (current && !current.userData.id) {
        current = current.parent;
      }
      
      if (current && this.hoveredHotspot !== current) {
        // Change color to bright gold/white on hover
        if (this.hoveredHotspot) {
          this.hoveredHotspot.userData.ringMesh.material.color.setHex(0xd4af37);
          this.hoveredHotspot.userData.coreMesh.material.color.setHex(0xd4af37);
        }
        
        this.hoveredHotspot = current;
        this.hoveredHotspot.userData.ringMesh.material.color.setHex(0xffffff);
        this.hoveredHotspot.userData.coreMesh.material.color.setHex(0xffffff);
        
        document.body.style.cursor = 'pointer';
      }
    } else {
      if (this.hoveredHotspot) {
        this.hoveredHotspot.userData.ringMesh.material.color.setHex(0xd4af37);
        this.hoveredHotspot.userData.coreMesh.material.color.setHex(0xd4af37);
        this.hoveredHotspot = null;
        document.body.style.cursor = 'default';
      }
    }
  }
}
