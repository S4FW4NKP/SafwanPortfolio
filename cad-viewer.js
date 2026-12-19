document.querySelectorAll(".cad-interactive").forEach(function (viewer) {
    const canvas = viewer.querySelector(".cad-interactive-canvas");
    const placeholder = viewer.querySelector(".cad-interactive-placeholder");
    const loadButton = viewer.querySelector(".cad-load-button");
    const status = viewer.querySelector(".cad-viewer-status");
    const modelPath = viewer.dataset.modelSrc;
    const modelSize = viewer.dataset.modelSize;
    const lightScale = viewer.dataset.lightScale ? Number(viewer.dataset.lightScale) : 1;
    const verticalAxisOnly = viewer.dataset.rotationAxis === "vertical";
    let loaded = false;

    async function createViewer() {
        const [THREE, { GLTFLoader }, { DRACOLoader }] = await Promise.all([
            import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),
            import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js"),
            import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/DRACOLoader.js")
        ]);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
        camera.position.set(6, 4.5, 8);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: true
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        scene.add(new THREE.HemisphereLight(0xffffff, 0x536273, 2.2 * lightScale));

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
        keyLight.intensity *= lightScale;
        keyLight.position.set(5, 8, 6);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0x7ab9e8, 1.2);
        fillLight.intensity *= lightScale;
        fillLight.position.set(-5, 2, -4);
        scene.add(fillLight);

        status.textContent = "Downloading the " + modelSize + " GLB model with its materials…";
        const loader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath(
            "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/"
        );
        loader.setDRACOLoader(dracoLoader);
        const gltf = await new Promise(function (resolve, reject) {
            loader.load(
                new URL(modelPath, document.baseURI).href,
                resolve,
                undefined,
                reject
            );
        });
        gltf.scene.traverse(function (object) {
            if (object.isLight) object.intensity *= lightScale;
        });
        const content = new THREE.Group();
        content.add(gltf.scene);

        const bounds = new THREE.Box3().setFromObject(content);
        if (bounds.isEmpty()) {
            throw new Error("The GLB file did not contain visible geometry.");
        }

        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const largestDimension = Math.max(size.x, size.y, size.z);
        const modelScale = 4 / largestDimension;
        content.position.copy(center).multiplyScalar(-1);

        const model = new THREE.Group();
        model.scale.setScalar(modelScale);
        model.add(content);
        scene.add(model);

        function resizeRenderer() {
            const width = canvas.clientWidth;
            const height = canvas.clientHeight;
            if (!width || !height) return;

            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        }

        let targetRotationX = 0;
        let targetRotationY = 0;
        const activePointers = new Map();
        let lastPinchDistance = null;

        canvas.addEventListener("pointerdown", function (event) {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            if (activePointers.size > 0 &&
                (event.pointerType !== "touch" ||
                    Array.from(activePointers.values()).some(function (pointer) {
                        return pointer.pointerType !== "touch";
                    }))) {
                return;
            }

            if (activePointers.size === 0) {
                targetRotationX = model.rotation.x;
                targetRotationY = model.rotation.y;
            }
            activePointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
                pointerType: event.pointerType
            });
            if (event.pointerType === "touch" && activePointers.size === 2) {
                const points = Array.from(activePointers.values());
                lastPinchDistance = Math.hypot(
                    points[1].x - points[0].x,
                    points[1].y - points[0].y
                );
            }
            canvas.classList.add("is-dragging");
            canvas.setPointerCapture(event.pointerId);
        });

        canvas.addEventListener("pointermove", function (event) {
            const previous = activePointers.get(event.pointerId);
            if (!previous) return;

            activePointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
                pointerType: previous.pointerType
            });
            const touches = Array.from(activePointers.values())
                .filter(function (pointer) {
                    return pointer.pointerType === "touch";
                });
            if (touches.length >= 2) {
                const distance = Math.hypot(
                    touches[1].x - touches[0].x,
                    touches[1].y - touches[0].y
                );
                if (lastPinchDistance && distance) {
                    const nextDistance = THREE.MathUtils.clamp(
                        camera.position.length() * lastPinchDistance / distance,
                        4,
                        20
                    );
                    camera.position.setLength(nextDistance);
                }
                lastPinchDistance = distance;
                return;
            }

            const bounds = canvas.getBoundingClientRect();
            targetRotationY += (event.clientX - previous.x) * (Math.PI * 2 / bounds.width);
            if (!verticalAxisOnly) {
                targetRotationX = THREE.MathUtils.clamp(
                    targetRotationX + (event.clientY - previous.y) * (Math.PI / bounds.height),
                    -0.75,
                    0.75
                );
            }
        });

        function stopDragging(event) {
            if (!activePointers.has(event.pointerId)) return;

            activePointers.delete(event.pointerId);
            const touches = Array.from(activePointers.values())
                .filter(function (pointer) {
                    return pointer.pointerType === "touch";
                });
            if (touches.length < 2) lastPinchDistance = null;
            canvas.classList.toggle("is-dragging", activePointers.size > 0);
            if (canvas.hasPointerCapture(event.pointerId)) {
                canvas.releasePointerCapture(event.pointerId);
            }
        }

        canvas.addEventListener("wheel", function (event) {
            event.preventDefault();
            const nextDistance = THREE.MathUtils.clamp(
                camera.position.length() * Math.exp(event.deltaY * 0.001),
                4,
                20
            );
            camera.position.setLength(nextDistance);
        }, { passive: false });

        canvas.addEventListener("pointerup", stopDragging);
        canvas.addEventListener("pointercancel", stopDragging);
        canvas.addEventListener("lostpointercapture", stopDragging);

        function render() {
            if (activePointers.size > 0) {
                model.rotation.x += (targetRotationX - model.rotation.x) * 0.24;
                model.rotation.y += (targetRotationY - model.rotation.y) * 0.24;
            }
            renderer.render(scene, camera);
            window.requestAnimationFrame(render);
        }

        canvas.hidden = false;
        placeholder.hidden = true;
        resizeRenderer();
        window.addEventListener("resize", resizeRenderer);
        render();
        status.textContent = verticalAxisOnly
            ? "Model ready. Drag horizontally to rotate around its center; pinch or scroll to zoom."
            : "Model ready. Drag to rotate; pinch or scroll to zoom.";
    }

    async function loadModel() {
        if (loaded || loadButton.disabled) return;

        loadButton.disabled = true;
        status.classList.remove("is-error");
        status.textContent = "Loading the 3D model…";

        try {
            await createViewer();
            loaded = true;
            loadButton.textContent = "Model loaded";
        } catch (error) {
            console.error("Could not load the interactive CAD model.", error);
            status.classList.add("is-error");
            status.textContent = "Unable to load the model: " + error.message;
            loadButton.disabled = false;
            loadButton.textContent = "Try loading again";
        }
    }

    loadButton.addEventListener("click", loadModel);
    loadModel();
});
