      (function () {
        "use strict";

        // ============================================================
        // 1. AUDIO SYNTHESIS (Web Audio API - subtle Minecraft UI click)
        // ============================================================
        const audioCtxState = { ctx: null, enabled: true };
        function playClick(pitch = 420) {
          if (!audioCtxState.enabled) return;
          try {
            if (!audioCtxState.ctx) {
              audioCtxState.ctx = new (
                window.AudioContext || window.webkitAudioContext
              )();
            }
            const ctx = audioCtxState.ctx;
            if (ctx.state === "suspended") ctx.resume();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "square";
            osc.frequency.setValueAtTime(pitch, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(
              pitch * 0.55,
              ctx.currentTime + 0.045,
            );
            gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
              0.001,
              ctx.currentTime + 0.055,
            );
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.06);
          } catch (e) {
            /* silent fallback */
          }
        }

        let toastTimer = null;
        function showToast(msg) {
          const el = document.getElementById("toast");
          el.textContent = msg;
          el.classList.add("show");
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
        }

        // ============================================================
        // 2. THREE.JS SCENE, RENDERER & LIGHTING
        // ============================================================
        const canvas = document.getElementById("scene-canvas");
        const isMobileDevice =
          (window.matchMedia &&
            window.matchMedia("(pointer: coarse)").matches) ||
          window.innerWidth < 768;
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: !isMobileDevice,
          alpha: false,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2),
        );
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = false;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x4b4768, 0.0085);

        const camera = new THREE.PerspectiveCamera(
          46,
          window.innerWidth / window.innerHeight,
          0.1,
          320,
        );
        camera.position.set(0, 1.55, 5.2);
        camera.lookAt(0.18, 1.15, 0);

        // Permanent Night Forest & Camp Theme
        const NIGHT_THEME = {
          label: "Midnight Forest Camp",
          top: "#010205",
          mid: "#030711",
          horizon: "#060d1a",
          bottom: "#02040a",
          fog: 0x02050c,
          hemiSky: 0x0a1224,
          hemiGround: 0x02040a,
          hemiInt: 0.0,
          sunColor: 0xff8e2b,
          sunInt: 0.0,
          sunPos: [-12, 5, 6],
          rimColor: 0xff8e2b,
          rimInt: 0.0,
          cloudColor: 0x050912,
          sunDisc: 0x1a2438,
        };

        const hemiLight = new THREE.HemisphereLight(0xffc696, 0x2f4166, 0.92);
        scene.add(hemiLight);

        const sunLight = new THREE.DirectionalLight(0xffb36b, 1.15);
        sunLight.position.set(28, 12, -45);
        scene.add(sunLight);

        // Soft front-left key light so the character skin & wood textures read clearly
        const keyLight = new THREE.DirectionalLight(0xfff1de, 0);
        keyLight.position.set(-8, 10, 14);
        keyLight.castShadow = false;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 2;
        keyLight.shadow.camera.far = 40;
        keyLight.shadow.camera.left = -10;
        keyLight.shadow.camera.right = 10;
        keyLight.shadow.camera.top = 10;
        keyLight.shadow.camera.bottom = -10;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0x6ea8ff, 0.65);
        rimLight.position.set(12, 6, -12);
        scene.add(rimLight);

        // ============================================================
        // 3. PROCEDURAL PIXEL TEXTURES FOR ENVIRONMENT
        // ============================================================
        function makeNoiseBlockTexture(
          baseHex,
          variance,
          accentHex = null,
          speckChance = 0.08,
        ) {
          const c = document.createElement("canvas");
          c.width = 16;
          c.height = 16;
          const ctx = c.getContext("2d");
          ctx.fillStyle = baseHex;
          ctx.fillRect(0, 0, 16, 16);

          const base = new THREE.Color(baseHex);
          const accent = accentHex ? new THREE.Color(accentHex) : null;

          for (let y = 0; y < 16; y++) {
            for (let x = 0; x < 16; x++) {
              const r = Math.random();
              if (accent && r < speckChance) {
                ctx.fillStyle = "#" + accent.getHexString();
              } else {
                const delta = (Math.random() - 0.5) * variance;
                const col = base.clone().offsetHSL(0, 0, delta);
                ctx.fillStyle = "#" + col.getHexString();
              }
              ctx.fillRect(x, y, 1, 1);
            }
          }
          const tex = new THREE.CanvasTexture(c);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        }

        // Procedural crisp 16x16 pixel texture for the Player Vault Chest
        function makeVaultChestTexture(isFront) {
          const c = document.createElement("canvas");
          c.width = 16;
          c.height = 16;
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#8b5a2b";
          ctx.fillRect(0, 0, 16, 16);

          // Subtle plank grain lines
          for (let y = 0; y < 16; y++) {
            ctx.fillStyle =
              y % 4 === 0 ? "#69401b" : y % 2 === 0 ? "#9c6633" : "#855326";
            ctx.fillRect(0, y, 16, 1);
          }
          // Reinforced dark iron border frame
          ctx.fillStyle = "#252b36";
          ctx.fillRect(0, 0, 16, 2);
          ctx.fillRect(0, 14, 16, 2);
          ctx.fillRect(0, 0, 2, 16);
          ctx.fillRect(14, 0, 2, 16);
          // Subtle Wakanda cyan corner rivets
          ctx.fillStyle = "#4ee6c8";
          ctx.fillRect(1, 1, 1, 1);
          ctx.fillRect(14, 1, 1, 1);
          ctx.fillRect(1, 14, 1, 1);
          ctx.fillRect(14, 14, 1, 1);

          if (isFront) {
            ctx.fillStyle = "#1b1f27";
            ctx.fillRect(6, 2, 4, 2);
          }
          const tex = new THREE.CanvasTexture(c);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        }

        // Original Minecraft Texture Pack (Classique 26.4 & below) embedded base64
        // STRICT 1:1 VOXEL SCALE: 1 Block = 1.0 x 1.0 x 1.0 world unit = 1 single 16x16 texture!
        const BLOCK_SIZE = 1.0;
        const MC_TEX = {
          grass_top:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACsElEQVR42j2T227kRABEj/vmdns8npuSWbFZEKx4BL6AT+HDgQDaC5uExDvj8b3dbh5moaR6LJVKVZX8/MtP8XC34fndiWmYAVBaMnYTxmrSlSH4gB9m4hJJRMJq73i8f2G1c4iEhMf7Cm0VqdPYlWHqPfk2Y55mLs8tdmVY7TK0VRzf7mmrHre2xBhRJlPMPnB+apFKXKkF8xTQmUbIhHkKKC3JN5ZPvz4zdh5lJLdvtqjn92dSpzFWoa1iCQtSS5qqJytS+npklFeBMhKpJbZIWO0cn36vEPvXJTFCeZMzNBP5NiMrUnQqybeWV98fmHqPH2bS/BrFD9doqdOo2QeyIuXxz88c7kqqDzXZOsVYzdh6zg8N60PONHjOjw1+nEmdRiqBUALVfu4p9o7965KuHklzw9BMSCXw9YyQgqn37O9KZh9oP/dka8vYTgS/IFJn6OuR4ANLWIgxEnwg32YIKbArw+a44uX9mepDTVwg+EB3Hsi3FuU2Fj/M5BuLyTQkMHUepQX5xpKtU4JfWMJCmhv84BEyoTjkVB9r1NhODJeR1S7j8tJBBFdaYoSm6unrEZVKjDO4MqVdFoqD4/zYkiQJQkhBvnPU/7S40jJPM8U+o6k67MpwfLunOw1k65TTQwMkVB9rpBaYTCO680CaKcbOQ4zYIuXprxOJuI6p+rvGbTLaqif4QHmbM0+B9jSwhAVx+92Orh5Z5oX2NJCIBJMp/OAZu2v/EIkxQpIwNBObY0EMC9oqxMNvL9jc4Mf5/wVKLVlC5OsfjrjSkiQJxd5R7B0ATdVxeLPBlRZR3uSEeeGbH1/R1wO3326xucEWhud3J85PDckX5+EyoowkK1IuVcfTHxXi8tLhx5mH+xdMppn6maGZ+A+p02y/KmhPPeubnNNDw/Tl2uWx4F+C3mgPLME8vwAAAABJRU5ErkJggg==",
          grass_side:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACVElEQVR42l2SMW/acBDFf9gOJQ0Qm1TCjeIEaDpWIBgqVUJC7VCWjF2qDuz9BN2y9BNl6lAJKWsVAVulmrhxEmylwS6BYIwtd6C2SG463b37v/fu/qn3n19HM9dDlASCRUh2Z5OZ67ElZ/CmPgBSWkRKiwR+SCab5sZwyT17SuCHCABRGJHJpkmJKaS0iHaxGvTuFmQLmwR+CMDSCwj8kI0nElJaZLkIELypz/7VclX4DwCYuR6Vm4jAD5HSIt7UZ0vOUBhMmN8t8KY+B1cB0u7QY6f6Dn58Jw9cbnoUIFExvppweAsXexvIvb+UVAUsByYeJVVBaFbL5OwzmtUynXaDvd8+zWqZkqpQUhUObwFg/3K5IgKa1TJxSKbtYlgOWlFGH41XDIBhOQkoqfW/k1MVTNulpCq0ahVS375+irq9YQLO14+YnJ0A0KpVAOj2hg9yrShj2i5aUUbUdrLHMbikKtxf/2Q7m2Ey8zAshzCKGOgjclsZnOmcycxjMvPQijIAQpx0e0P00RjTdhM1huVg2m7ieb132j/HtN3VDrSizGn//EFz3fv64GMrwvqiWrVKYqXTbqAVZQzLSeqG5aCPxuijMfn6EabtIn58++o4ZgijCGc6p/5yl25vyHY2w0xtIE2vcaZzhFSKgT7iQFW4+TXAsBxSXz68iQzLoVktJ5sFePG8wPp1HkdsRYg/Rqxi+MfHtF300Th5LLYR/41WrZJYEeKbxqCN8D7Z/mn/nFatQqfdoNsbJtdYVybFSafdeMCarx9ROjtBH40T8LrFmPQff9RA680bYpAAAAAASUVORK5CYII=",
          dirt: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAB/ElEQVR42l2Sv2vbQBiGHzsuOMQ/pHaQ2iLqqHQsEfZWMIhOXjx2KRn8b3TLkr8oU4aCi7sVguWhUMjZAkFOoq2kunZsCkYdzB2ybzp9353ee5/vrdxeXxZCpgBESQ6A77kc18I4o2Obuj+ezvE9lxPnWeOq3agzCRYYjVMAdkXBn5d9vn39gtE4xfdcmmd1luut/vlMSKb3ksrt9WUxns61ymjQQ32X1dQK4wxAn6sKmfLX6uJ7Lh3bRMhUH1JqjmUA4FgGHdtkNOhpi1WAZnKHkCm+5zIJFvQvzgG08iRYAPAdFwAhU12rRUlOGGc4loGQqQalXlGG9zv4TNM2iZKcjm3ie+4hA4BWd8jy7kZbUC8p7x3LIEpyHMvYT0Ed7tgmjw8/aDf2xMM4Y1cUzISkeVYnW21Yrrcs11vNpao24+kcIVM9d/X8KMk1k3JvEiyIknzPwLEMDaUMTXkvXzy2UlUNBUVZGQ16OJZBGGe6HsYZQqYImdLqDomSnJOP799eKYVdUZCtNnTfvGA8ndNu1FnbPWqrB7LVhmqlwkxIXtkmP+9nhHFG5dOHd0UYZ/QvzjVZgNfPnx4k8HgpK1VAXwaY//pHlOQHCVQ2jhMqZLqfggqT77k82T1q+pNgge+5OvfHCQWoqY3Kt1JtdYd07m505tU0VF+J/geMLz8uuJAzzAAAAABJRU5ErkJggg==",
          coarse_dirt:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAADQklEQVR42j3R206bBQDA8f936JG2tKUtLaUUShk4UMsKzhiZsMzDNMYLTTTRC+OtD+Cd4cYLHmEvYEKyJUaN20zGDCUYxqxU6QK0pcWufD3AR4FCz60XZv5e4Sc8/O6LbkpR6XS65EqnAMyHAtz55Sm3pgOsx//B57Bw/2mS2zNBNnZzfPPpHPci23w8N4Xk6zMt9pr0rERTGHQaNLKEWqnS9FwjsR3D77IyHwqwnz/BYTbwzswY+ZMKiewRW0kFcT4U4OFmgiuDDuKZIoMuK/FMkcTvDxh22yid11hajmDUygD8sBZndWufL98LM+y2IacUFXfoJvNDFyQOVQQB2q02gw4LfrcNxDIWowedJOLrtwJQOq+RUlQAxHang7K1wh/JQ9582c/jaIq5V0cQgIP8CT5nLzsHRS7rTZ4RAGBq2Mn3j2IAyLniKdVaE2uPHoCgtw+ApKLSaLbI5E+4OuRElkSEQpTs0RkA4bEBSuc15IXpUQRBIFsoA5DoDtBWnjM3OcTC9CgAj/9M0Wc1Mel38uDJHr5+K9lCGUmWkAwacdGo0zAfCrCZUHDJFzisPZxWatxbe4anz8xWUsHco2c/d4xWI3N2UcPXb8VuNiD6+q10Ol3u/LyJxahFJ4nk1Qp6rYwIbO4858qQE7fNROn0khcisTR3V+PI1WoDv8dGNKWgk0Q2dnM4LQZEQWB23AtAq9kmWyjzdjiI1aRHEASWliOEgh4krSwuXvW76NHKLEyPMh30sJ0p8tXtMO1ul99iaSZH3Fx/ycehes7m3iGPtvbxhW9hrpcQvv38RrfZaAH8/9yj17L2d4Z6q4NmeJawQSGvVljfPsDZa0Sj1eC1m8jkT5DemPAuxvbzzE4Mki2UKZQvqDVavDszRv74DCW9h0YSKZYrBAfs2MwGLmsNPnh9HKvZgAgw4Xfx4/oOR2eXFCtt6vUmKUVl1NuHUa9hJZbm/dfG+StdAOCzhVf4NZpiL3f834JOEpFFgU9uTKHp1Ln/NEm2UCYSS6PXafn6o+s82cnyVmiEjd0cS8sRggN2ggN25BctAa+DlKLispuY6naxXPuQ4ehP7B6qVKoNAMpnVUJBDwB3V+P09xr5F6XIVbNlhR7nAAAAAElFTkSuQmCC",
          mossy_cobble:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACyUlEQVR42m2SwWobVxSGP43l+BpGoxHVGGmkjmQTJCEcF1pHULoqWahdGUq67KZe9wG6867ZZ9lXyMZQKMYPoCDULmxXkUSDsZBGJhaZGeXaXE1HdRdTTze9q8Pl/Jz/nP9Lff/jl/f+RPH86x8A+KXzM8pXAAhTUN3Js7xb4UmP++sq9VqdJ3tPCIKA3y5foT2Is9ks46sxe3b7f8U1o00QDRiOhpyfnfO608HSWmjZdAOA87NznIqD604BKBZyXL+b40kPJUn+g2hAt3+MbZdw3SkawOnpKQCvOx3mXABgaS2UhJrRJs8uE7+HWRZsN4qYZUG3f8zE77G2s7NzZOXzuLMZN3dnRCqi1TxgOBqyeuTjz1aEYcgnjS/4e/09AJuPNkFEoKXRDg8Pmfg9inuS7UaRVvMAp+KQ0XU2ZJUgCKjX6jgVB096WForWWvPbqMFQUCrecDg9wme9HAqDuOrMbZdIqPriJJHt3/Mq19fUjPiA+tyF+UrnIrD2tP9p0cA05shahHR/7NLyWrgulMmfo+Pqxa5fAZExNu3f5D6K4Ntl5BeivX0OumHRoDGp2WWdytGixN8X2GWBZbWYrQ4IafnoOwxlxd8GEmCIMB1p6S++e7ze2EKioUcs2sPoZPYBLDtEgBn7glCB3+iEKZI6tSLn17cu+4UqcfxKUlC4sMrm/sAzLlA/essp+f4bPs5aSBewY/pU/5/EwpbMYmXgx7ZdAMVqSQlgPHVmDXDvj0SpuBxs8DmxgZ61OC9P6b6uJBgXLQt0mGeVGSQ/yhPEAS8edMnkzFIm2VBYSvP9bt5HJMdO3oQ63IXyyiBHePc7R8D0GoexCjXjDbLuxU1o53wXjb3uRzM0OVuckTXnfJBykQ8WpzEKBv27VFt6xnD0ZAwDAmXS+ZcEKmIhXKZ3gyRXoowDKnX6nz17FuEEKSVxe3GFf8ADVFkV/vDroIAAAAASUVORK5CYII=",
          oak_log:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABVklEQVR42nVSu07DQBAcTopc2IlOcSw3nGksYdHQICpa+Af4Dv6JfyBtJJoIKRTISFS+NJad6BTswqKAAva0Z8dTec/7mJndk8eH659cG9xenUKXDQBgtSlwf3fhxDeXCVQcYLne2tzKtBD4h+d5qEyLsZiDGgP4a1DvD3h5KzCGxXwGAFiut4N/QsUBACCSvlPwWexsHE4noEEEqhN8AoEnpklov8/PQmRKItfGDhUA7GMkfag4sA13X9/ORB5bCa8f5eAxnE5QmRaZkui6zsrLlBw2OEabClQcOI7TVsgTABCR9K2mNAmdgn4hN89hkCk5MLK/b+5JJH08Pb+7EkgvTYykj9WmGG3mMCAJx5AmofWk3h/geZ5zXILvWZeN1ci1cg/owMhI5w74FnTZYDGfWVn9gyNWgifwtak4QL0/QJeNc0C5Ng470dfMmfQ30z+kyrT4BSPIoQb/dtuVAAAAAElFTkSuQmCC",
          oak_log_top:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABcElEQVR42oWTwU7CQBCGP7BNaEvJpsUEQjx40+gLGK6efAGPvoCP40v4InrzzIkQjJEEazYWuiQbogfcYUtE5tLO7Mzs//8z27i7ufguSkuehhyrhLle4nyAY5UwetXi+2cAQVFa7m+v8M3YiiiMMbYi76QMv0oAojCu5T08PhO4bk8vIwB62SYpUm2MXqCXKynQrDB6AcDl+Sl5GhL4Ha+HFwBUZr0JqKyGyMXGk6nkBC6hl8VUZo2xFX+Zi0dhvEH36wdFaSXo7P3tQ2gAArs/6IqvkhZFaWnmaYixFUYvpOvss6I/6KKSFippSeEukjwNabqDSLWFpxNSL1ciokOzS6HJAXPw3Xf3PyhKu7fYUajp4YlclHa7B0YvZGxOyNnnZjq+wL7gtT3wk5xo/cF+Wg6ZjFGzkhtqi+NZHB1tl2yXAsB4MpUVPmRujEKhrzJQGcZWqKQlSADyTkqx50E1/OfsQ/vvOZ+dKOZ6CcAPC2q9SMfVlWAAAAAASUVORK5CYII=",
          spruce_log:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABPElEQVR42nVSwU7DMAx9SyuWtKkQrbhUII58BP//ERwHExKq1gmlaYLUrByGM6fdfHPiZ/u9583bazOPzuPpUaMfJgCAOVq8PN8nefVQotY59t0Qa411EPgPuZUw1uFWzoMaAzg3CD7g/aPDrchkBgDYd8PqT9Q6BwBUpUoAX4dLcTjNoEEUhBN8QgSwwrbRl487gUJJjM7HoQJAfKxKhVrnsWEmNslEnkcKu2+zegynGcY6FErC//pIr1By3eDa2gSodZ4oTq6QJgAgqlJFTm2jE8ASyMVLNiiUXAm59JtrUpUKu8+flALxpYlVqWCO9mazZAOicC3aRkdNgg+QW5kcl+A+98MUOXKuXAM6MBIyuQPuQj9MyGQWaS0PjrYSvIDbVuscwYdzI3ZAo/PJdmLJmW+ydGZ5SMY6/AF3eaB0dM7q9wAAAABJRU5ErkJggg==",
          spruce_log_top:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABVElEQVR42o2TPU7EMBCFvw1OJvIiQiKx0tIAFd0egIJbcGGOQEVHQRFpmygIothZshSJHW9YflxlJjPP7z3PLB7urvaVicilJ9YxXdPhYoBYx2yrTx+H/wBUZSLuN2vC0xpLKgmtsZwtY95WHQCpJAd1j08lyqE9v24BENEAZGKpDTSt9Q1NO+QAbi+X5NKjQsTNzQUAdrcAoJgxcrmX7buvUa5ARGN3C1pjOXZcPpWETKZYVSYak1NjWdtRxhA72uss8bFOB0NVLj2tGbTpEdWYhuvVuQfU6QQaMsmlJ3JFmUwuOyPL2n5jM5cQ8c/jZMy/VWV+xnCaQwahyd4Dh1oEzWVtMaZBRPvmScIAcjAHYdF0c/KjHJ1y+Ixu4twIz8cWIFF77I7jEhgnLBNnkv3VVPeMXkKRnVKMJul0YgIMC/VxfKGU26qQyV/rvMpP6JoB8At0HrQdhpzZgAAAAABJRU5ErkJggg==",
          oak_leaves:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABt0lEQVR42l2TsW6DMBCGf1tNBhBkiOqlCxkyIFXyjswe8RB+Ch6Dp+AhUPYgpI5IlTJ0SJZ2oOrQIBiS4Tqd5cJmc3f/f9+dRZonBADn01UUZUZN1QljNQFAW/dCH/YEAPfpge1ug7buBQAUZUaf79+Q290G59NVAEBTdSLNE/q5/GIcZhirqT9+iEgFWIcr8FeUGd2GCS+vz5BcUR/2pA97Op+uYrvbIFIBxmFGUWbU1r2IVODUASBWIQBAAgBbvk8PpHlCbd2LWIWIVAAA7o6Tm6pzjp+M1TQOs1Psjx8CAG7DhFiFLpgLbXebf0UcMD+ZAd2nh+ubOaV5QutwBW5JjsPsktM8IR8QA16HK/A0lnyk3zurMKC27kWaJ8ROjNWOD7cpfaU0T+jy9uV+GquJHbCqsZqaqhN8lqzk93l5+8JyFwC4qbBLdzZWE8PkzeQ7fdhTUWbkj9tfKFmUGY3DjJ/L7z8Oy13gSflFmqoT8vP9G5EKHAffTVN1gneBYTJ9diCM1cRBy/n7s+fisQrBorEKIf3k5fz5jfBDYtic3FSdkLdhwvKBcCDbvk8Pt0h+W8Zq+gND6EdAgm/7ygAAAABJRU5ErkJggg==",
          spruce_leaves:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABW0lEQVR42n2TQWvCQBCF3wimXkUS1qpo0yIUTA/JKf8gt/hTzc1/kJN7aDxJqRYtFUvvoofpIUxYktXTsjuzvPd2vkWQRAwAQRLx4+uIZR/OYw7TuKoBgOzlLJzHTMPZhL3nPnSWU5BEXCxXJI06y8n1FavpAMfNN34/j2WNgNPHD7yXPlpy2fUVA4DrK9ZZTqKkpgO0Ow7UdIAgifi4OeB6vuCw3hEAkGmp3XFwPV9QLFckMURJVqmHacw6y+lu49/XCb2xh3bHgV7Y47QAQC9yEkuH9Y7AQLFcUW/slW64GUfeCJJbosgDur7iIIlYauE85uFswuYK2/jqY6qfVxfrzab6LTXTadXfsGrAYqo1QEuNCDartnexEVmSaIxPL0oiqxE+OHeJbFi9pWZz6vqKK/6l2ap2B7RW/fPYgNm/b3ELNHJ9xZJpX2wxenuCqdYd9iqkzT8gLv8BStortw0D2vUAAAAASUVORK5CYII=",
          oak_planks:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABgElEQVR42n2TwUrDUBBFTzGFJlF5PJU2CCJ1JXTlwoX/ILh34dIf8mP6MxURSiza8GibvEAodZFMnAb1bgIzw8y99930pi9PO18VhP2IKDygi8Jv/6y/vr0TAIT9CF8V+ArS+RehOcTEA8J+1A77qkBmAVKXEZpDArkujeT8tF2YumzvqokHyHxibM0gnX/xkdXbR7Ze8pEVLLIcgKGNAVhkOUMb79UXWU4wvrxgcn3ALP3kKjkDYNJc1LWuFJeX3N3YWgLUlJarNS4vMfEAl5d4t2HWUBf9IjU0tczA5SWO8se0WOl1GxJjWwb6uqD3/DDZaa0jG+15IJB+d6Y3fXnayTtrjSfHR/yHwm9JXVbnYLla/2hrvuKHfkLtD4B3G4L6evSrPpSBeglAYixp14PfcqB7khfdCx7vb5mlnyTGtpkf+20bV52DsMmF/j+C5Wrd0hRjNHVZLjUx2lcNA9EtWUiMxVdFG6Tx5UWbAZnT6D0/THY6710/tCf6XxB8AwRB/0LtnfO1AAAAAElFTkSuQmCC",
          white_wool:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACrklEQVR42j2S2XLbNgBFD0AA4qrdVqy0TvvS//+ZdiZJx0skS1YsWRspgiRI9EGNn+/MnXPnHvHt8ckbrShthZSSQZaSpSmrzU8CKRkPBwQy4OnlBa0Uk9EQgN3+QNu2iM126402DLIUgLppaBrH8XzGe8/FWpxzRGGIVord4YDRmjgK0VojbFV5KQSb7Y4gCJhNJ7Rty6koKEvLsN+nZzS2rgFIogghBMWlxP0iKK3lZjxGK8Vmu6PrOno9w3gw4Hm1Jur1uJ2MAdifTpTWcj+f0ziH2B9P/mJLLqWlnyakSQLe87BY0nUdWZKQpQnnvMBWFV9++wzAYrW+Fvzz/V/v2pY4Crm/u+N5teZSlkRhiNGKxrVcypJBlhLIgGOeE4chjXOEvR6i6zoPUNU1XddxLgoA2q7DaE2WJBitOeU5eXFhPrsFoLiUVE2NeFouPcD9fP4RtF1LHIZ44Gl5vW82naCV4mIt3kMSR3jvEee88B7Pcv1K2Ovx+dOM0lre3vcYpWi7Dq0UjXNcrGU6GuJcy7korgUPPxbeaE3bdcymE74+PCKlZNTvE0cRu8OB6Wj04cnr25Y0iUnjGABR1bUXQlBV//8cRzjnqOrmOiWK6LqOt907YdhDBYqqrjiczowGfdTjYkkQBEyGV0V/rFYIBNPJGI/ncbFESkkgJWmQsFivARhkGUYbxPPyxXs8x3OOlJK//vwDFQR8fXikcY7ZdEKWplzKkp4xH+jHc87LZoM45bn/JYwQgsY56rrB1hXWVrwfj9yMx6RJTGgMb/v9lXA0RCmFaNvWe+/ZHQ40jeN2MuaY56hAYbQiCkPqpmG1+QlAP0sxWrM/HLF1jfj723dvjOF+fse5KNjtD4TGcHd7QxAEvG63NE3DsN8nCkOeli9IKfn97hNSCP4DQ6l9zeoH4DsAAAAASUVORK5CYII=",
          red_wool:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACVElEQVR42j2Ty24bVwyGP/JwrpZsOXHTTQqjRdEU6PP2LfJEQTetEcByJVuuZ3Tmdg6zGKULrkjiJ/n9lD9/+dlNYcqOIrQGrSnHMSPAdSGoCPshYQLbQgF4mzPJwVqDQoX7zdWaiANLdkoFdzhNzuKZSgUTOI4ZE6iC0AjYpgiIwMOpRwXe1YYIlFkYk/OuUoogTCkDcNcWNGXJSx9J7lg3J6YMN6ViKhziQgZKhds68BQTpcKuCgCchpmn88z97oouDlihQnbnecw0Aa5LxYHHmDhNC00QChX+jYnZnR/rQAv89dyxONjzmC+KwrZcFcfklCpYgOTwPGZaExoRHmOiVEEQ2gD22/sNAP/FyJKdJkAThOxgKrSmbJuaY3cmJufTpf6lj8zZsb9PPQD3u5WC95HsTmUKDvuYOAw9t5WyM+XYnXGgMaVQwa4LxXG+HDtKFe7qwJicp5gIwv/xMmam7FwXQnJ4mRYcsNcpYwp1EG6rwEO/IAIbEyoV3hZnY8LdpgXg62tPa8LHm3Vi+fzHry4CU3IAbq8aumFgTk52pzYlO5zGRBmEIDBnp1+cKxPsMS6oCFsTAL7fZPcd5zkhAsq6ymFcDdVe8Fqha+NhzIjAx9YIKjz0MynDrlxJDMlRgd8vFA7debX1thDc4cPFol0cGJbMTaFMyTlNTvZMY0IZlK+v64Q3VeDTpsUaC/jFosc4s6sCU3aCwLZUfto1vMWBw5AQEq0JpnAcEvtzj/3TzRQqfKgD5yWzPydM4X0dCLoqLr6+dRWUfVxv8kO9PuE3XCwtGct/zYAAAAAASUVORK5CYII=",
          campfire_log_lit:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAADDUlEQVR42lWSX2hbZRTAf0lumqZNrlljb9ImaVGzWFK1M7is0JegD270YUKxMHBKXxT0qchG31yfHIqUPlQQERndfGjxUd1aH8zYhl5nGEi72mx2bf7cmxvzh95ka3oT40NIOr+Xj++cwzm/8+MzLc6+3gRI5SoEPA5sNhsAtVqNVK4C8L/407mAx4GQylXIl6sUdIOtVBm30wpAv6uXgMfBUfPW3a5tHyHgcRAccgPwYK/AtbgKwNy0h1SuwupvOja7g9nn8uC0E3nR05kOIKzfTQMwEnAB0NXdy8qZbaRXG8TmRe6tvMyp93aIDG+y9OsE3/TFWU+9wFaqDICp7WDxx3+QGlk0yyCC9WjfGxezAGiyyrn1Uf74boTyxm2WrvsIeByYU7kK40acJ5UySrOfC6Emy7EEdaNG3aihySqxeZHpn0IAnJj+E01WuRZXSeUqmAMeB1LUy51PG1gEK0vKMRK74Q5FYjeMRbAyYMrT43Sxcmab879EGLY/bhGs300TmxeJzYs06gZ6KU9keJMbF7MIVhsLO90ALJ4uoTzaAkAv5UiWzYwbcUwvnXyjqRezHB5U6eruZcCUxxycxO8b4GP750hRb8fH9dU+Lm/WOTyo4h48TiGbRBDd/lbXYpa5sEBkuIQU/RnX6ATlDS+arBKameKDL58nbSjMhRNc3uxFdPvRi1kszxx79pLo9vORN8eyEWHD/iZj2hqWrhKu0QkCZz8hf+drxrQ13j2tIVZ3uPXwX/RmDza7E7Po9uP3DXDlvsJC8Cpfffg3UtSLa3SCnqG3eby32qHQZJUvnlzAHJykTW4JBE9cSj/aotv/GpJep2vnJu/H3+LmX0OMG5+x98PvhGam2P72e6SolzFtDUmvcyvfQC9mWxJFt59MUu4IXAheBSA0M0V54zaarJLYDbNsRDhvTXDlvoLS7OfwoNqSuF9ofWdzcJL9QppZ3iGTlPE9sJNJijj7Rgi/chIyCkuqhN6s4zseJZOUjwgAMkmZU7GzpDMK+4U0ejGLs2+Qp4e0a9vv/wBYhFgJOCkopwAAAABJRU5ErkJggg==",
          campfire_fire:
            "data:image/png;base64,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",
          crafting_top:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABjklEQVR42qWTv2vCQBzFPxdKpTH+QKxo5kCdAjo4OvoHVBehTs5OxcnZSTo5d2rBRboWHDt2UHBSELoVcRBr0ivt0HSQhERjKfRNj7vvfe99794TubTmvH98ARA9OyWfUChmUoRhvFoz3zrY8hNNjeA4DiIePXUebq4A6PaGNEoGyaQa2mCzkdw9L+i0awBcXt+juJvd3pBWxTx6GCCZVGlVTLq9obcmcmnNyScUWhWTwWSJtGzUmOYVSMsONFFjGvVClv5oyuztGyWfUGiUDK+gaurUC1kA6oUszfJur1k2PA7QKBnkEwpKMZMKyHa5tGw2G+nd6nJ/XTGT4mR/Tv8Yjy9bpPV6wP04aODKH0yWR7kfCv9EQIG0bG6fFt7cfh72Q6EKqqZOs2wgLZtm2aBq6kjLDvxIoMF4tQ68dph5XBfuu3K8WiP085hzEReekdxRwpr5H7o/mjLf+rLgWvkv6I+mdNq1XRY0NQJAp12jP5oeSN2X7R4G0NTILgtCCC+iF3Hxa5xnb9/44/8D97Cyq1gPM7kAAAAASUVORK5CYII=",
          crafting_front:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACR0lEQVR42m2TT0gUcRTHPzu5sDNTMkzm7uBJO4xSpwiVJLx0UbJjhzyFkIcg6GJIQUX/IAg7VdClrpIoEh5COqUUpB402i3WTStmV51hmWF+s7CsdZid2Q17lwfvvd+X9/2+7y9htB3+8+zmEHJSQZEPATBx/y0DGYWsWwGguzXFUlHw+NZ5ohBBjct3ZpAA5KRCUBXYrsfG1wLjY30sFUU8vFQU3Lg2iO16iKCGCGpYZQcgBIhA5KSC0dGGoenhA7GPLfYZH+uj7IfbBNUQ2NB0AFoAllezAGR0BYCiIyg5Pj/9AIDC5g4lx+fb+na81dnBngbAuYET5K1djhvHADhZH/r1fY+oD3BltcCj68NMTi3Q2dUOfAkpiKCGoencfviGvLWL7XphrlOwXQ/b9QCYnFo4SMEqO2hqCqtaQ1NTAHGO9AF48nw6rllrLxoAHz8XSOtq2Pi9d0CD2cUV0rrK3avD5HI5AD7N7DQARkd6AZhe3Aiv0AFHW4/EGkT95jhzqpuX83UNbNejfWCCuXcr9AzdQ04qIe+6BpEurx5caFBo9oGcVMjn8wCYpolVduK7N+uhqSlM0zwoYsgxy5au8L7JBznbBWBtfZuMrlB0BGtj/VyaeM3s4koDoP90J4amx3+hK6j91wdy3SumaTI60sv8hx8hQLRis8c1NYUt9uN6VBNBjbmnF2N6LQBlv0KZCpqawtB0gqr4R4PoD0RzzdEiSQkKm+FNS44PQFpXyegKW55AkhIsr2YpOT5pXY1nACQpwV/xTBsesZRhigAAAABJRU5ErkJggg==",
          crafting_side:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACJElEQVR42m2TsWvUYBjGf5feySVRCaG2F5w8F6GOYoUOBXER9B/QRenQreN1ULGDOHR0EMFFd0Uogouj10lbREuvlrtTKU1618Q0IV9KY64OX5PmqC+Ed3i/PN/7/Hi+kjV6+vD5g5uoFQ1NHQGg8eQ9UzWNVrAPwKWzVZqOYPHhLbISccr9hbcoAGpFI04EbhDyfb3L7MwkTUfkh5uOYH5uGjcIEXGKiFNs3wOQApmIWtGwzo9iGSbzc9NsRgdsRgfMzkziR3KbOJHClmECUAZYXmkBUDM1ABxPsONFRCIBoNvpseNFjJs6O14EwLipHwvcmJqgbfe5aJ0D4PLRVlubu2TzzHe2gdxoTVoQcYplmDx++oa23c+7KwbyC0LcIBy2WrRg+x6GXsVO0qFe5FP0n/EAGDmjnVrQyxCGMRP1Ma7fe8bAXuZra5vPnV2C5C+DRPDHD3B6ezi9PaqlQ7a2fVY2+nKDu7evAjA21WD9wyPuNF7Tay7mDLJ5sepxysulNSngBiFqRaPdbuf9IAhxxQCAtt3H0Kv40X7esyoXg8SPV3K4+mLotoxH8echiO8+fmHc1E/kYMMNAFj99puaqeF4EqLMQvdY4NqVC1iGmb+Fepz+NwfqUVZEnKKpIyx9+ikFshWLGTf0as5AHAkaejUPU5wUGPjRPj4SkGWYxIkYApVlIDtXrLKilOh2egVv5Dx+hQJFKbG80jrxFgAUpcQ/waUxahChvTcAAAAASUVORK5CYII=",
          full_moon:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADgklEQVR42s1XPWsVURA9M7t9CETBSqyEkC6/IkX+QP6AvY1/xEbsBQuxsMgvEAsJCIaAkF5QQdJKdo7F3Jn78faRl0a88Mi+l917zpw7H2cFALHTEtxvcedduTOY7EiC3JnUQEBWAaX8Jev1dmwmTwaRDUL1+7wK3gD7swJAoCq510gkwFTjmrkVN5Spcc9rMrfADuR/RQSi7f/rUinABdyVWCEyPFioyAa4iFZwba5Ft+cCCdKSAK25pjmJJOlHMa/lj4gmmKh2wE5M+6QsG5IGUMp3g0wCmhVwLeT6NY/SV7kDXIsCukmoI24QaAKCDi4KaJArSrdHMW9GX2UPcNUJkJbE1OVBSEtbSjIIhAIDQANEAS4EILUyRgUCuILLAD4luP8m0CxPQkgYBLDFgUpFOAlCVMGFTUmnAtLlZGZ7nHUBV5088iAAqeUaZScCioC2wMylFiFQqsFVa1uPFAWKnKo1D9qES9l1guoMKQT6aAiFy96TIiieE7G3WZ5bfwQkSp3XhBvBP3+57s7w/MMbnJye4cXzZ9jbP8D7d29hQcAIKCHUJEILrNK4NvtQjd7zwCWPIwjQq8sLAMDJ6RkAYG//wJ/fuL8t4c3+oSN4m6TZjJoEHVcQefDwUdPbJAHbcl2bJbp9Tg4DqIng8ZOnqUSs629fcfP7V3dvbf3bB5jec8jj/MMbHB4d4/DouFNhb/8gj+E+S++a6W3/JomT0zNcXV7g6vIilTg8Os4jaO/NwLndnMzjSFXp22s0Ga9d4vWrl7j+9rWL9uPHT81v5V7WIdSeqg1kdM1QdFPNFlj50Bb8/PE9wW9+/wKA7rfxfp+GloRWHJEwslx1Wm06IhN0mu9oRN74l+WPk1huQS6F0C1YCJEGK8RqIyIhKtnRBI0KdHIejfd2RRks3ThmRh1A8WlNSuQGLWcBm/quNwGWU40AzLy7SRgKGRRgQ4AGcgEaEnVfdt5wHj2diDuZMBMWPi8muRFWBoutjOMatRVCkUvVHW0xpdEvmA+I+jy3dqopwcX6DpeGg2lISCugluA+EfuqnDs/12xJGhTFTFidakIfUMSyaslqxldCNkbPLQpUOauH48JiUOgJGeP1HqY0AhqjH15M1pxx45Ii6WTdlo8dk03zyswfHPH6e0F3FPGmE05GEI1tnGo2tm607ZilEv/DV7P/7eX037+e/wWyFOLQfRHu/AAAAABJRU5ErkJggg==",
          steve:
            "data:image/png;base64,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",
          alex: "data:image/png;base64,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",
        };

        const texLoader = new THREE.TextureLoader();
        function loadMcTex(dataUri) {
          const tex = texLoader.load(dataUri);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.generateMipmaps = false;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        }

        const campfireFireTex = texLoader.load(MC_TEX.campfire_fire);
        campfireFireTex.magFilter = THREE.NearestFilter;
        campfireFireTex.minFilter = THREE.NearestFilter;
        campfireFireTex.generateMipmaps = false;
        campfireFireTex.encoding = THREE.sRGBEncoding;
        campfireFireTex.wrapS = THREE.ClampToEdgeWrapping;
        campfireFireTex.wrapT = THREE.RepeatWrapping;
        campfireFireTex.repeat.set(1, 1 / 8);

        const tGrassTop = loadMcTex(MC_TEX.grass_top);
        const tGrassSide = loadMcTex(MC_TEX.grass_side);
        const tDirt = loadMcTex(MC_TEX.dirt);
        const tCoarseDirt = loadMcTex(MC_TEX.coarse_dirt);
        const tMossy = loadMcTex(MC_TEX.mossy_cobble);
        const tOakLog = loadMcTex(MC_TEX.oak_log);
        const tOakLogTop = loadMcTex(MC_TEX.oak_log_top);
        const tSpruceLog = loadMcTex(MC_TEX.spruce_log);
        const tSpruceLogTop = loadMcTex(MC_TEX.spruce_log_top);
        const tOakLeaves = loadMcTex(MC_TEX.oak_leaves);
        const tSpruceLeaves = loadMcTex(MC_TEX.spruce_leaves);
        const tPlanks = loadMcTex(MC_TEX.oak_planks);
        const tWhiteWool = loadMcTex(MC_TEX.white_wool);
        const tRedWool = loadMcTex(MC_TEX.red_wool);
        const tCraftTop = loadMcTex(MC_TEX.crafting_top);
        const tCraftFront = loadMcTex(MC_TEX.crafting_front);
        const tCraftSide = loadMcTex(MC_TEX.crafting_side);
        const tCampfireLog = loadMcTex(MC_TEX.campfire_log_lit);

        // Authentic per-face 1:1 materials (NO stretched UV repeats!)
        const matGrassTop = new THREE.MeshStandardMaterial({
          map: tGrassTop,
          roughness: 0.94,
        });
        const matGrassSide = new THREE.MeshStandardMaterial({
          map: tGrassSide,
          roughness: 0.94,
        });
        const matDirt = new THREE.MeshStandardMaterial({
          map: tDirt,
          roughness: 0.96,
        });
        const matOakLogSide = new THREE.MeshStandardMaterial({
          map: tOakLog,
          roughness: 0.92,
        });
        const matOakLogTop = new THREE.MeshStandardMaterial({
          map: tOakLogTop,
          roughness: 0.92,
        });
        const matSpruceLogSide = new THREE.MeshStandardMaterial({
          map: tSpruceLog,
          roughness: 0.92,
        });
        const matSpruceLogTop = new THREE.MeshStandardMaterial({
          map: tSpruceLogTop,
          roughness: 0.92,
        });
        const matCraftTop = new THREE.MeshStandardMaterial({
          map: tCraftTop,
          roughness: 0.88,
        });
        const matCraftFront = new THREE.MeshStandardMaterial({
          map: tCraftFront,
          roughness: 0.88,
        });
        const matCraftSide = new THREE.MeshStandardMaterial({
          map: tCraftSide,
          roughness: 0.88,
        });
        const matPlanks = new THREE.MeshStandardMaterial({
          map: tPlanks,
          roughness: 0.88,
        });

        const blockMaterials = {
          grass: [
            matGrassSide,
            matGrassSide,
            matGrassTop,
            matDirt,
            matGrassSide,
            matGrassSide,
          ],
          coarse_dirt: new THREE.MeshStandardMaterial({
            map: tCoarseDirt,
            roughness: 0.96,
          }),
          dirt: matDirt,
          mossy_cobble: new THREE.MeshStandardMaterial({
            map: tMossy,
            roughness: 0.95,
          }),
          oak_planks: matPlanks,
          oak_log: [
            matOakLogSide,
            matOakLogSide,
            matOakLogTop,
            matOakLogTop,
            matOakLogSide,
            matOakLogSide,
          ],
          spruce_log: [
            matSpruceLogSide,
            matSpruceLogSide,
            matSpruceLogTop,
            matSpruceLogTop,
            matSpruceLogSide,
            matSpruceLogSide,
          ],
          oak_leaves: new THREE.MeshStandardMaterial({
            map: tOakLeaves,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.9,
          }),
          spruce_leaves: new THREE.MeshStandardMaterial({
            map: tSpruceLeaves,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.9,
          }),
          white_wool: new THREE.MeshStandardMaterial({
            map: tWhiteWool,
            color: 0xebe2d2,
            roughness: 0.92,
          }),
          red_wool: new THREE.MeshStandardMaterial({
            map: tRedWool,
            roughness: 0.92,
          }),
          crafting_table: [
            matCraftSide,
            matCraftSide,
            matCraftTop,
            matPlanks,
            matCraftFront,
            matCraftSide,
          ],
          iron: new THREE.MeshStandardMaterial({
            map: makeNoiseBlockTexture("#2a2e36", 0.1, "#404652", 0.12),
            roughness: 0.65,
            metalness: 0.35,
          }),
        };

        // ============================================================
        // 4. NIGHT SKY DOME, PIXEL MOON, STARS & TRUE VOXEL WORLD
        // ============================================================
        const skyCanvas = document.createElement("canvas");
        skyCanvas.width = 4;
        skyCanvas.height = 256;
        const skyCtx = skyCanvas.getContext("2d");
        const skyTex = new THREE.CanvasTexture(skyCanvas);
        skyTex.encoding = THREE.sRGBEncoding;

        const skyGeo = new THREE.SphereGeometry(180, 24, 16);
        const skyMat = new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          fog: false,
        });
        const skyMesh = new THREE.Mesh(skyGeo, skyMat);
        scene.add(skyMesh);

        // Twinkling pixel stars
        const starCount = 260;
        const starPos = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount; i++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI * 0.44 + 0.04;
          const r = 148;
          starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
          starPos[i * 3 + 1] = Math.cos(phi) * r + 8;
          starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
        }
        const starGeo = new THREE.BufferGeometry();
        starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
        const starMat = new THREE.PointsMaterial({
          color: 0xe6eeff,
          size: 1.05,
          transparent: true,
          opacity: 0.85,
          fog: false,
        });
        const stars = new THREE.Points(starGeo, starMat);
        scene.add(stars);

        // Blocky Minecraft Full Moon + GLSL soft halo
        const sunGroup = new THREE.Group();
        let charShaderUniforms = null;
        const sunHaloUniforms = {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(0x9bc4ff) },
        };
        const sunHalo = new THREE.Mesh(
          new THREE.PlaneGeometry(46, 46),
          new THREE.ShaderMaterial({
            uniforms: sunHaloUniforms,
            transparent: true,
            depthWrite: false,
            fog: false,
            blending: THREE.AdditiveBlending,
            vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
            fragmentShader: `
            uniform float uTime;
            uniform vec3 uColor;
            varying vec2 vUv;
            void main() {
              vec2 d = vUv - 0.5;
              float dist = length(d) * 2.0;
              float pulse = 0.94 + 0.06 * sin(uTime * 0.9);
              float glow = pow(clamp(1.0 - dist, 0.0, 1.0), 2.5) * 0.52 * pulse;
              gl_FragColor = vec4(uColor, glow);
            }
          `,
          }),
        );
        const moonTex = loadMcTex(MC_TEX.full_moon);
        const sunCore = new THREE.Mesh(
          new THREE.PlaneGeometry(34, 34),
          new THREE.MeshBasicMaterial({
            map: moonTex,
            fog: false,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        sunCore.position.z = 0.3;
        sunGroup.add(sunHalo, sunCore);
        sunGroup.position.set(16, 26, -96);
        sunGroup.lookAt(0, 6, 0);
        scene.add(sunGroup);

        // Moonlit dark clouds
        const cloudMat = new THREE.MeshBasicMaterial({
          color: 0x263554,
          transparent: true,
          opacity: 0.68,
          fog: false,
        });
        const cloudGroup = new THREE.Group();
        const cloudSpecs = [
          [-44, 34, -84, 24, 6],
          [-18, 38, -94, 28, 7],
          [16, 33, -88, 22, 5],
          [46, 36, -78, 25, 6],
          [-64, 30, -72, 19, 5],
          [0, 30, -76, 18, 4],
          [32, 43, -100, 28, 7],
          [-32, 41, -104, 26, 6],
        ];
        cloudSpecs.forEach(([x, y, z, w, d]) => {
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, 2.0, d),
            cloudMat,
          );
          mesh.position.set(x, y, z);
          cloudGroup.add(mesh);
        });
        scene.add(cloudGroup);

        // Campfire = satu-satunya sumber cahaya dunia 3D
        const campfireLight = new THREE.PointLight(0xff8e2b, 7.5, 26, 1.5);
        campfireLight.position.set(-1.0, 0.95, -1.5);
        scene.add(campfireLight);

        const lanternLight = new THREE.PointLight(0xffbe55, 1.8, 10, 1.5);
        lanternLight.position.set(2.02, 1.65, 0.35);
        scene.add(lanternLight);

        // Soft top-front fill light for the Crafting Table close-up (keeps top 3x3 grid crisp)
        const craftLight = new THREE.PointLight(0xffe1a8, 1.1, 4.6, 1.9);
        craftLight.position.set(-1.55, 1.75, -3.25);
        scene.add(craftLight);

        // Warm interior glow inside the red/white wool camp tent
        const tentLight = new THREE.PointLight(0xffa94d, 1.85, 6.2, 1.6);
        tentLight.position.set(-4.0, 0.95, -5.55);
        scene.add(tentLight);

        // Soft vault chest rune aura light
        const vaultLight = new THREE.PointLight(0x4ee6c8, 0.35, 3.8, 2.0);
        vaultLight.position.set(1.58, 0.82, -0.78);
        scene.add(vaultLight);

        function applySkyTheme() {
          const t = NIGHT_THEME;
          const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
          grad.addColorStop(0.0, t.top);
          grad.addColorStop(0.42, t.mid);
          grad.addColorStop(0.56, t.horizon);
          grad.addColorStop(0.72, t.bottom);
          grad.addColorStop(1.0, t.bottom);
          skyCtx.fillStyle = grad;
          skyCtx.fillRect(0, 0, 4, 256);
          skyTex.needsUpdate = true;

          scene.fog = new THREE.FogExp2(t.fog, 0.042);
          hemiLight.color.setHex(0x2b3f66);
          hemiLight.groundColor.setHex(0x060912);
          hemiLight.intensity = 0.16;
          sunLight.color.setHex(0x6f94d6);
          sunLight.intensity = 0.24;
          sunLight.position.set(12, 18, -14);
          keyLight.intensity = 0;
          rimLight.color.setHex(0x4c6fa8);
          rimLight.intensity = 0.08;
          lanternLight.intensity = 1.8;
          craftLight.intensity = 0;
          tentLight.intensity = 1.7;
          vaultLight.intensity = 0;
          cloudMat.color.setHex(0x0b1222);
          cloudMat.opacity = 0.78;
          sunCore.material.color.setHex(0x8aa6d8);
          if (sunHaloUniforms) {
            sunHaloUniforms.uColor.value.setHex(0x3a5688);
          }
          if (charShaderUniforms) {
            charShaderUniforms.uFirePos.value.copy(campfireLight.position);
            charShaderUniforms.uRimWarm.value.setHex(0xff8e2b);
            charShaderUniforms.uRimCool.value.setHex(0x120c08);
            charShaderUniforms.uAmbientTint.value.setHex(0x05070d);
            charShaderUniforms.uRimIntensity.value = 0.25;
          }
        }
        applySkyTheme();

        // ============================================================
        // TRUE 1x1x1 MINECRAFT VOXEL WORLD BUILDER (InstancedMesh)
        // Every single block is a real 1x1x1 cube with 1 single 16x16 texture!
        // ============================================================
        const worldGroup = new THREE.Group();
        scene.add(worldGroup);

        const voxelMap = new Map();
        function setBlock(x, y, z, type) {
          const ix = Math.round(x),
            iy = Math.round(y),
            iz = Math.round(z);
          voxelMap.set(`${ix},${iy},${iz}`, { x: ix, y: iy, z: iz, type });
        }

        // 1. Ground grid (block top sits exactly at y = 0.0 because cube center is at y = -0.5)
        for (let x = -18; x <= 18; x++) {
          for (let z = -22; z <= 6; z++) {
            let topY = -1;
            const distCenter = Math.hypot(x + 0.5, z + 1.5);
            if (z <= -10) {
              topY =
                Math.round(
                  Math.sin(x * 0.28) * 1.1 + Math.max(0, (-z - 10) * 0.28),
                ) - 1;
            } else if (distCenter > 8.5) {
              topY = Math.sin(x * 0.5) * Math.cos(z * 0.4) > 0.35 ? 0 : -1;
            }
            for (let y = -1; y < topY; y++) {
              setBlock(x, y, z, "dirt");
            }
            setBlock(x, topY, z, "grass");
          }
        }

        // Cozy coarse_dirt camp path clearing around campfire
        const dirtCoords = [
          [-2, -1],
          [-1, -1],
          [0, -1],
          [-2, -2],
          [-1, -2],
          [0, -2],
          [-3, -2],
          [-1, -3],
          [0, -3],
          [-2, -3],
          [-3, -3],
          [-3, -1],
        ];
        dirtCoords.forEach(([x, z]) => setBlock(x, -1, z, "coarse_dirt"));

        // Mossy cobblestone accents on hillside
        const mossySpots = [
          [-4, 0, -9],
          [-5, 0, -9],
          [3, 0, -10],
          [4, 0, -11],
          [-8, 0, -6],
          [6, 0, -8],
        ];
        mossySpots.forEach(([x, y, z]) => setBlock(x, y, z, "mossy_cobble"));

        // Oak Planks camp platform where the player & vault chest stand (top surface at y=0.0!)
        for (let x = 0; x <= 2; x++) {
          for (let z = -1; z <= 1; z++) {
            setBlock(x, -1, z, "oak_planks");
          }
        }

        // 2. Real Block-by-Block Oak Tree
        function placeOakTree(bx, gz, trunkH = 4) {
          for (let y = 0; y < trunkH; y++) {
            setBlock(bx, y, gz, "oak_log");
          }
          const top = trunkH;
          for (let dy = -2; dy <= 1; dy++) {
            const r = dy <= -1 ? 2 : 1;
            for (let dx = -r; dx <= r; dx++) {
              for (let dz = -r; dz <= r; dz++) {
                if (dy === 1 && Math.abs(dx) === 1 && Math.abs(dz) === 1)
                  continue;
                if (
                  r === 2 &&
                  Math.abs(dx) === 2 &&
                  Math.abs(dz) === 2 &&
                  (dx + dz + dy) % 2 === 0
                )
                  continue;
                if (dx === 0 && dz === 0 && dy < 0) continue;
                setBlock(bx + dx, top + dy, gz + dz, "oak_leaves");
              }
            }
          }
        }

        // 3. Real Block-by-Block Spruce / Pine Tree
        function placeSpruceTree(bx, gz, trunkH = 6) {
          for (let y = 0; y < trunkH; y++) {
            setBlock(bx, y, gz, "spruce_log");
          }
          const layers = [
            { dy: -4, r: 2 },
            { dy: -3, r: 1 },
            { dy: -2, r: 2 },
            { dy: -1, r: 1 },
            { dy: 0, r: 1 },
            { dy: 1, r: 0 },
          ];
          layers.forEach(({ dy, r }) => {
            const ly = trunkH + dy;
            if (ly < 2) return;
            for (let dx = -r; dx <= r; dx++) {
              for (let dz = -r; dz <= r; dz++) {
                if (r > 0 && Math.abs(dx) === r && Math.abs(dz) === r) continue;
                if (dx === 0 && dz === 0 && ly < trunkH) continue;
                setBlock(bx + dx, ly, gz + dz, "spruce_leaves");
              }
            }
          });
          setBlock(bx + 1, trunkH, gz, "spruce_leaves");
          setBlock(bx - 1, trunkH, gz, "spruce_leaves");
          setBlock(bx, trunkH, gz + 1, "spruce_leaves");
          setBlock(bx, trunkH, gz - 1, "spruce_leaves");
        }

        // Forest trees framing the menu & character (moon stays clearly visible!)
        placeSpruceTree(-6, -3, 6);
        placeOakTree(-5, -7, 4);
        placeSpruceTree(-9, -8, 7);
        placeSpruceTree(-4, -12, 6);
        placeOakTree(-10, -13, 5);

        placeSpruceTree(6, -3, 6);
        placeOakTree(5, -7, 4);
        placeSpruceTree(9, -6, 7);
        placeSpruceTree(10, -12, 8);
        placeOakTree(-1, -15, 5);
        placeSpruceTree(-7, -16, 7);
        placeSpruceTree(6, -16, 7);
        placeOakTree(12, -16, 5);
        placeSpruceTree(-13, -15, 7);

        // 4. Real Block-by-Block Camp Props (TRUE 1x1x1 scale!)
        // Sitting log beside campfire (2 oak_log blocks)
        setBlock(-3, 0, -1, "oak_log");
        setBlock(-3, 0, -2, "oak_log");

        // Authentic Minecraft Crafting Table block beside the campfire/tent (Camera target: In-Game Commands)
        setBlock(-2, 0, -4, "crafting_table");

        // Block-by-block A-frame Tent (red_wool + white_wool) with open doorway & solid back wall (Camera target: Crate Keys)
        for (let dz = -7; dz <= -5; dz++) {
          setBlock(-5, 0, dz, "red_wool");
          setBlock(-3, 0, dz, "red_wool");
          setBlock(-5, 1, dz, "white_wool");
          setBlock(-3, 1, dz, "white_wool");
          setBlock(-4, 2, dz, "red_wool");
        }
        // Solid wool back wall of tent (keeps doorway at z=-5 completely open!)
        setBlock(-4, 0, -7, "red_wool");
        setBlock(-4, 1, -7, "white_wool");
        // Cozy oak floor flush at y=0.0 inside tent doorway
        setBlock(-4, -1, -6, "oak_planks");
        setBlock(-4, -1, -5, "oak_planks");

        // Build ONE InstancedMesh per block type for locked 60 FPS!
        const groupedByType = {};
        voxelMap.forEach((b) => {
          if (!groupedByType[b.type]) groupedByType[b.type] = [];
          groupedByType[b.type].push(b);
        });

        const unitBlockGeo = new THREE.BoxGeometry(
          BLOCK_SIZE,
          BLOCK_SIZE,
          BLOCK_SIZE,
        );
        const dummy = new THREE.Object3D();

        Object.entries(groupedByType).forEach(([type, list]) => {
          const mat = blockMaterials[type];
          if (!mat) return;
          const inst = new THREE.InstancedMesh(unitBlockGeo, mat, list.length);
          inst.receiveShadow = renderer.shadowMap.enabled;
          inst.castShadow =
            renderer.shadowMap.enabled &&
            type !== "grass" &&
            type !== "coarse_dirt" &&
            type !== "dirt";
          list.forEach((b, idx) => {
            dummy.position.set(b.x, b.y + 0.5, b.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            inst.setMatrixAt(idx, dummy.matrix);
          });
          inst.instanceMatrix.needsUpdate = true;
          worldGroup.add(inst);
        });

        // Cozy Wool Tent interior details (sleeping mat + hanging lantern + mini mystery crate)
        const tentInteriorGroup = new THREE.Group();
        // Red wool blanket sleeping mat flush on tent floor (y=0.0)
        const matBlanket = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.14, 1.48),
          new THREE.MeshStandardMaterial({ map: tRedWool, roughness: 0.92 }),
        );
        matBlanket.position.set(-4.0, 0.07, -5.85);
        // White wool pillow at the back of the sleeping mat
        const matPillow = new THREE.Mesh(
          new THREE.BoxGeometry(0.78, 0.2, 0.42),
          new THREE.MeshStandardMaterial({
            map: tWhiteWool,
            color: 0xf4ede0,
            roughness: 0.9,
          }),
        );
        matPillow.position.set(-4.0, 0.16, -6.32);
        // Tiny iron chain + glowing lantern hanging from roof peak (-4, 2.0, -5.3)
        const tentChain = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.55, 0.06),
          blockMaterials.iron,
        );
        tentChain.position.set(-4.0, 1.72, -5.3);
        const tentLanternBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.28, 0.24),
          new THREE.MeshBasicMaterial({ color: 0xffd06b }),
        );
        tentLanternBody.position.set(-4.0, 1.38, -5.3);
        const tentLanternCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.07, 0.28),
          blockMaterials.iron,
        );
        tentLanternCap.position.set(-4.0, 1.54, -5.3);
        const tentLanternBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.07, 0.28),
          blockMaterials.iron,
        );
        tentLanternBase.position.set(-4.0, 1.22, -5.3);
        // Small Crate Key mystery box tucked beside doorway (gold lock accent!)
        const miniCrate = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.42, 0.42),
          new THREE.MeshStandardMaterial({
            map: makeVaultChestTexture(true),
            roughness: 0.8,
          }),
        );
        miniCrate.position.set(-3.68, 0.21, -4.85);
        miniCrate.rotation.y = 0.28;
        const crateGlowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.12, 0.06),
          new THREE.MeshBasicMaterial({ color: 0xffcf48 }),
        );
        crateGlowStrip.position.set(0, 0.02, 0.22);
        miniCrate.add(crateGlowStrip);

        // Gentle floating miniature golden key icon right above mini crate
        const keyIconGroup = new THREE.Group();
        const keyGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd84d });
        const keyHead = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.16, 0.05),
          keyGoldMat,
        );
        keyHead.position.set(-0.1, 0, 0);
        const keyStem = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.05, 0.05),
          keyGoldMat,
        );
        keyStem.position.set(0.08, 0, 0);
        const keyTooth1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.09, 0.05),
          keyGoldMat,
        );
        keyTooth1.position.set(0.11, -0.06, 0);
        const keyTooth2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.07, 0.05),
          keyGoldMat,
        );
        keyTooth2.position.set(0.18, -0.05, 0);
        keyIconGroup.add(keyHead, keyStem, keyTooth1, keyTooth2);
        keyIconGroup.position.set(-3.68, 0.72, -4.85);

        tentInteriorGroup.add(
          matBlanket,
          matPillow,
          tentChain,
          tentLanternBody,
          tentLanternCap,
          tentLanternBase,
          miniCrate,
          keyIconGroup,
        );
        worldGroup.add(tentInteriorGroup);

        // 5. Real-scale Minecraft Campfire at (-1, 0, -1.5) (Camera target: Ranks)
        const campfireGroup = new THREE.Group();
        campfireGroup.position.set(-1, 0.0, -1.5);
        // Small stone ring accents around campfire block
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const st = new THREE.Mesh(
            new THREE.BoxGeometry(0.26, 0.16, 0.26),
            blockMaterials.mossy_cobble,
          );
          st.position.set(Math.cos(ang) * 0.58, 0.08, Math.sin(ang) * 0.58);
          campfireGroup.add(st);
        }
        // Crossed charred campfire logs
        const logMat = new THREE.MeshStandardMaterial({
          map: tCampfireLog,
          roughness: 0.92,
        });
        for (let i = 0; i < 4; i++) {
          const lg = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.2, 0.22),
            logMat,
          );
          lg.position.set(
            i < 2 ? 0 : i === 2 ? -0.25 : 0.25,
            i < 2 ? 0.1 : 0.28,
            i < 2 ? (i === 0 ? -0.25 : 0.25) : 0,
          );
          lg.rotation.y = i < 2 ? 0 : Math.PI / 2;
          campfireGroup.add(lg);
        }
        // Animated Minecraft campfire_fire.png crossed planes
        const firePlaneMat = new THREE.MeshBasicMaterial({
          map: campfireFireTex,
          transparent: true,
          alphaTest: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const flames = [];
        for (let i = 0; i < 2; i++) {
          const fp = new THREE.Mesh(
            new THREE.PlaneGeometry(0.9, 0.95),
            firePlaneMat,
          );
          fp.position.set(0, 0.62, 0);
          fp.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
          fp.userData = { baseY: 0.62, phase: i * 1.4 };
          campfireGroup.add(fp);
          flames.push(fp);
        }
        // Rising blocky campfire smoke puffs
        const smokeMat = new THREE.MeshBasicMaterial({
          color: 0x717987,
          transparent: true,
          opacity: 0.36,
        });
        const smokePuffs = [];
        for (let i = 0; i < 7; i++) {
          const s = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.22, 0.28),
            smokeMat,
          );
          s.position.set(
            (Math.random() - 0.5) * 0.16,
            0.9 + i * 0.42,
            (Math.random() - 0.5) * 0.16,
          );
          s.userData = {
            speed: 0.4 + Math.random() * 0.2,
            phase: Math.random() * Math.PI * 2,
          };
          campfireGroup.add(s);
          smokePuffs.push(s);
        }
        // Rising glowing ember cubes for extra richness during Ranks close-up
        const emberCount = isMobileDevice ? 8 : 16;
        const embers = [];
        const emberGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
        const emberMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
        for (let i = 0; i < emberCount; i++) {
          const em = new THREE.Mesh(emberGeo, emberMat);
          const radius = 0.08 + Math.random() * 0.26;
          const ang = Math.random() * Math.PI * 2;
          em.position.set(
            Math.cos(ang) * radius,
            0.45 + Math.random() * 1.6,
            Math.sin(ang) * radius,
          );
          em.userData = {
            ang,
            radius,
            speed: 0.45 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2,
          };
          campfireGroup.add(em);
          embers.push(em);
        }
        worldGroup.add(campfireGroup);

        // 6. Real-scale Fence Post + Hanging Minecraft Lantern right beside oak planks deck
        const fenceGroup = new THREE.Group();
        const fPost = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 1.85, 0.22),
          blockMaterials.oak_log,
        );
        fPost.position.set(2.35, 0.92, 0.35);
        const fArm = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.18, 0.18),
          blockMaterials.oak_log,
        );
        fArm.position.set(2.18, 1.82, 0.35);
        const lanternBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.38, 0.32),
          new THREE.MeshBasicMaterial({ color: 0xffd06b }),
        );
        lanternBody.position.set(2.02, 1.54, 0.35);
        const lanternCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.09, 0.38),
          blockMaterials.iron,
        );
        lanternCap.position.set(2.02, 1.74, 0.35);
        const lanternBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.08, 0.38),
          blockMaterials.iron,
        );
        lanternBase.position.set(2.02, 1.34, 0.35);
        fenceGroup.add(fPost, fArm, lanternBody, lanternCap, lanternBase);
        worldGroup.add(fenceGroup);

        // 7. Procedural 3D Player Vault Chest on oak planks deck (Camera target: Player Vaults)
        const vaultChestGroup = new THREE.Group();
        vaultChestGroup.position.set(1.58, 0.0, -0.78);
        vaultChestGroup.rotation.y = -0.38;

        const vaultSideMat = new THREE.MeshStandardMaterial({
          map: makeVaultChestTexture(false),
          roughness: 0.78,
          metalness: 0.18,
        });
        const vaultFrontMat = new THREE.MeshStandardMaterial({
          map: makeVaultChestTexture(true),
          roughness: 0.78,
          metalness: 0.18,
        });
        const vaultBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.875, 0.58, 0.875),
          [
            vaultSideMat,
            vaultSideMat,
            new THREE.MeshBasicMaterial({ color: 0x10282a }),
            vaultSideMat,
            vaultFrontMat,
            vaultSideMat,
          ],
        );
        vaultBase.position.set(0, 0.29, 0);
        vaultBase.castShadow = true;
        vaultBase.receiveShadow = true;

        // Glowing emerald-cyan vault interior surface visible when lid opens
        const vaultCoreMat = new THREE.MeshBasicMaterial({
          color: 0x4ee6c8,
          transparent: true,
          opacity: 0.35,
        });
        const vaultCoreGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.74, 0.74),
          vaultCoreMat,
        );
        vaultCoreGlow.rotation.x = -Math.PI / 2;
        vaultCoreGlow.position.set(0, 0.585, 0);

        // Hinged lid group pivoted at back edge
        const vaultLidPivot = new THREE.Group();
        vaultLidPivot.position.set(0, 0.58, -0.4375);
        const vaultLidMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.89, 0.27, 0.89),
          [
            vaultSideMat,
            vaultSideMat,
            vaultSideMat,
            vaultSideMat,
            vaultFrontMat,
            vaultSideMat,
          ],
        );
        vaultLidMesh.position.set(0, 0.135, 0.4375);
        vaultLidMesh.castShadow = true;
        const vaultClasp = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.22, 0.08),
          new THREE.MeshStandardMaterial({
            color: 0xd9edf7,
            metalness: 0.7,
            roughness: 0.3,
          }),
        );
        vaultClasp.position.set(0, 0.02, 0.895);
        const vaultRune = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.08, 0.02),
          new THREE.MeshBasicMaterial({ color: 0x4ee6c8 }),
        );
        vaultRune.position.set(0, 0.0, 0.045);
        vaultClasp.add(vaultRune);
        vaultLidPivot.add(vaultLidMesh, vaultClasp);

        vaultChestGroup.add(vaultBase, vaultCoreGlow, vaultLidPivot);
        worldGroup.add(vaultChestGroup);

        // 8. Character pedestal reference group (soft contact shadow on planks at y=0.0)
        const pedestalGroup = new THREE.Group();
        const shadowGeo = new THREE.PlaneGeometry(1.15, 0.85);
        const shadowCanvas = document.createElement("canvas");
        shadowCanvas.width = 64;
        shadowCanvas.height = 64;
        const sctx = shadowCanvas.getContext("2d");
        const sgrad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        sgrad.addColorStop(0, "rgba(0,0,0,0.58)");
        sgrad.addColorStop(1, "rgba(0,0,0,0)");
        sctx.fillStyle = sgrad;
        sctx.fillRect(0, 0, 64, 64);
        const shadowTex = new THREE.CanvasTexture(shadowCanvas);
        const contactShadow = new THREE.Mesh(
          shadowGeo,
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
          }),
        );
        contactShadow.rotation.x = -Math.PI / 2;
        contactShadow.position.set(0, 0.015, 0);
        pedestalGroup.add(contactShadow);
        pedestalGroup.position.set(1.15, 0.0, 0.45);
        scene.add(pedestalGroup);

        // 9. Warm floating fireflies around the night forest & camp
        const snowCount = isMobileDevice ? 28 : 56;
        const snowPositions = new Float32Array(snowCount * 3);
        const fireflySeeds = [];
        for (let i = 0; i < snowCount; i++) {
          const fx = (Math.random() - 0.5) * 14;
          const fy = 0.4 + Math.random() * 4.2;
          const fz = -9 + Math.random() * 11;
          snowPositions[i * 3] = fx;
          snowPositions[i * 3 + 1] = fy;
          snowPositions[i * 3 + 2] = fz;
          fireflySeeds.push({
            bx: fx,
            by: fy,
            bz: fz,
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 0.8,
          });
        }
        const snowGeo = new THREE.BufferGeometry();
        snowGeo.setAttribute(
          "position",
          new THREE.BufferAttribute(snowPositions, 3),
        );
        const snowMat = new THREE.PointsMaterial({
          color: 0xd9ff70,
          size: 0.12,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const snowPoints = new THREE.Points(snowGeo, snowMat);
        scene.add(snowPoints);

        // ============================================================
        // 5. PROCEDURAL MINECRAFT 64x64 SKINS GENERATOR
        // ============================================================
        function createSkinCanvas(drawFn) {
          const c = document.createElement("canvas");
          c.width = 64;
          c.height = 64;
          const ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, 64, 64);
          drawFn(ctx);
          return c;
        }

        function paintBox(ctx, ox, oy, w, h, d, colorFn) {
          const fillRect = (x, y, rw, rh, col) => {
            ctx.fillStyle = col;
            ctx.fillRect(x, y, rw, rh);
          };
          const base = typeof colorFn === "string" ? colorFn : colorFn("front");
          const shade = (face) =>
            typeof colorFn === "function" ? colorFn(face) : base;

          fillRect(ox + d, oy, w, d, shade("top"));
          fillRect(ox + d + w, oy, w, d, shade("bottom"));
          fillRect(ox, oy + d, d, h, shade("right"));
          fillRect(ox + d, oy + d, w, h, shade("front"));
          fillRect(ox + d + w, oy + d, d, h, shade("left"));
          fillRect(ox + d + w + d, oy + d, w, h, shade("back"));
        }

        function addFace(
          ctx,
          ox,
          oy,
          skinTone,
          eyeColor,
          hairColor,
          mouthColor = "#7d4a3a",
        ) {
          paintBox(ctx, ox, oy, 8, 8, 8, skinTone);
          ctx.fillStyle = hairColor;
          ctx.fillRect(ox + 8, oy, 8, 8);
          ctx.fillRect(ox + 24, oy + 8, 8, 6);
          ctx.fillRect(ox, oy + 8, 8, 3);
          ctx.fillRect(ox + 16, oy + 8, 8, 3);
          ctx.fillRect(ox + 8, oy + 8, 8, 2);
          ctx.fillRect(ox + 1, oy + 11, 2, 2);
          ctx.fillRect(ox + 21, oy + 11, 2, 2);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(ox + 9, oy + 12, 2, 1);
          ctx.fillRect(ox + 13, oy + 12, 2, 1);
          ctx.fillStyle = eyeColor;
          ctx.fillRect(ox + 10, oy + 12, 1, 1);
          ctx.fillRect(ox + 13, oy + 12, 1, 1);
          ctx.fillStyle = mouthColor;
          ctx.fillRect(ox + 11, oy + 14, 2, 1);
        }

        function addNoise(ctx, x, y, w, h, alpha = 0.08, count = 24) {
          for (let i = 0; i < count; i++) {
            const rx = x + Math.floor(Math.random() * w);
            const ry = y + Math.floor(Math.random() * h);
            ctx.fillStyle =
              Math.random() > 0.5
                ? `rgba(255,255,255,${alpha})`
                : `rgba(0,0,0,${alpha})`;
            ctx.fillRect(rx, ry, 1, 1);
          }
        }

        const PRESET_SKINS = [
          {
            id: "frost",
            name: "Frost Explorer",
            defaultModel: "classic",
            canvas: createSkinCanvas((ctx) => {
              addFace(ctx, 0, 0, "#f2b895", "#1d3557", "#2b2d38");
              ctx.fillStyle = "#2b2d38";
              ctx.fillRect(32 + 8, 0, 8, 8);
              ctx.fillRect(32 + 8, 8, 8, 2);
              ctx.fillRect(32 + 9, 10, 2, 1);
              ctx.fillRect(32 + 13, 10, 1, 1);
              ctx.fillRect(32 + 24, 8, 8, 5);
              ctx.fillStyle = "#38bdf8";
              ctx.fillRect(32 + 8, 9, 8, 1);
              ctx.fillRect(32, 9, 8, 1);
              ctx.fillRect(32 + 16, 9, 8, 1);
              ctx.fillRect(32 + 24, 9, 8, 1);

              paintBox(ctx, 16, 16, 8, 12, 4, "#247ba0");
              ctx.fillStyle = "#e8e8e4";
              ctx.fillRect(23, 20, 2, 10);
              ctx.fillStyle = "#1a5a75";
              ctx.fillRect(20, 30, 8, 2);
              ctx.fillRect(32, 30, 8, 2);
              ctx.fillStyle = "#d9534f";
              ctx.fillRect(20, 36, 8, 2);
              ctx.fillRect(28, 36, 4, 2);
              ctx.fillRect(16, 36, 4, 2);
              ctx.fillRect(32, 36, 8, 2);
              ctx.fillRect(22, 38, 2, 4);
              ctx.fillStyle = "#c0392b";
              ctx.fillRect(22, 41, 2, 1);
              ctx.fillStyle = "#d1d5db";
              ctx.fillRect(23, 42, 1, 1);
              addNoise(ctx, 16, 16, 24, 16, 0.08, 40);

              paintBox(ctx, 40, 16, 4, 12, 4, "#f2b895");
              paintBox(ctx, 40, 16, 4, 9, 4, "#247ba0");
              ctx.fillStyle = "#1a5a75";
              ctx.fillRect(40, 27, 16, 2);
              ctx.fillStyle = "#2d8bb3";
              ctx.fillRect(40, 43, 16, 2);

              paintBox(ctx, 32, 48, 4, 12, 4, "#f2b895");
              paintBox(ctx, 32, 48, 4, 9, 4, "#247ba0");
              ctx.fillStyle = "#1a5a75";
              ctx.fillRect(32, 59, 16, 2);
              ctx.fillStyle = "#2d8bb3";
              ctx.fillRect(48, 59, 16, 2);

              paintBox(ctx, 0, 16, 4, 12, 4, "#364156");
              ctx.fillStyle = "#5c4033";
              ctx.fillRect(0, 29, 16, 3);
              paintBox(ctx, 16, 48, 4, 12, 4, "#364156");
              ctx.fillStyle = "#5c4033";
              ctx.fillRect(16, 61, 16, 3);
              ctx.fillStyle = "#4f5d75";
              ctx.fillRect(0, 44, 16, 1);
              ctx.fillRect(0, 60, 16, 1);
            }),
          },
          {
            id: "builder",
            name: "Meadow Builder",
            defaultModel: "classic",
            canvas: createSkinCanvas((ctx) => {
              addFace(ctx, 0, 0, "#f3b692", "#264653", "#3b3733");
              ctx.fillStyle = "#3b3733";
              ctx.fillRect(32 + 8, 0, 8, 8);
              ctx.fillRect(32 + 8, 8, 8, 2);
              ctx.fillRect(32 + 24, 8, 8, 4);
              paintBox(ctx, 16, 16, 8, 12, 4, "#6aa336");
              ctx.fillStyle = "#3b6cc4";
              ctx.fillRect(20, 24, 8, 8);
              ctx.fillRect(20, 20, 2, 4);
              ctx.fillRect(26, 20, 2, 4);
              ctx.fillRect(32, 24, 8, 8);
              paintBox(ctx, 40, 16, 4, 12, 4, "#f3b692");
              paintBox(ctx, 40, 16, 4, 4, 4, "#6aa336");
              paintBox(ctx, 32, 48, 4, 12, 4, "#8d949e");
              paintBox(ctx, 32, 48, 4, 4, 4, "#6aa336");
              ctx.fillStyle = "#5c626b";
              ctx.fillRect(32, 56, 16, 1);
              ctx.fillRect(32, 59, 16, 1);
              paintBox(ctx, 0, 16, 4, 12, 4, "#3b6cc4");
              ctx.fillStyle = "#f3b692";
              ctx.fillRect(0, 29, 16, 1);
              ctx.fillStyle = "#e5e7eb";
              ctx.fillRect(0, 30, 16, 2);
              ctx.fillStyle = "#404550";
              ctx.fillRect(0, 31, 16, 1);
              paintBox(ctx, 16, 48, 4, 12, 4, "#3b6cc4");
              ctx.fillStyle = "#f3b692";
              ctx.fillRect(16, 61, 16, 1);
              ctx.fillStyle = "#e5e7eb";
              ctx.fillRect(16, 62, 16, 2);
              ctx.fillStyle = "#404550";
              ctx.fillRect(16, 63, 16, 1);
            }),
          },
          {
            id: "sakura",
            name: "Sakura Nomad",
            defaultModel: "slim",
            canvas: createSkinCanvas((ctx) => {
              addFace(ctx, 0, 0, "#fae1cf", "#a63464", "#3b2434");
              ctx.fillStyle = "#3b2434";
              ctx.fillRect(32 + 8, 0, 8, 8);
              ctx.fillRect(32 + 8, 8, 8, 2);
              ctx.fillRect(32 + 24, 8, 8, 7);
              ctx.fillStyle = "#ff9ec9";
              ctx.fillRect(32 + 13, 9, 2, 2);
              ctx.fillStyle = "#fff5f8";
              ctx.fillRect(32 + 14, 10, 1, 1);
              paintBox(ctx, 16, 16, 8, 12, 4, "#f8e9ef");
              ctx.fillStyle = "#e57ea8";
              ctx.fillRect(20, 20, 2, 12);
              ctx.fillRect(26, 20, 2, 12);
              ctx.fillRect(32, 20, 8, 12);
              paintBox(ctx, 16, 39, 8, 3, 4, "#7d3a58");
              paintBox(ctx, 40, 16, 4, 12, 4, "#fae1cf");
              paintBox(ctx, 40, 16, 4, 8, 4, "#f0a6c4");
              paintBox(ctx, 32, 48, 4, 12, 4, "#fae1cf");
              paintBox(ctx, 32, 48, 4, 8, 4, "#f0a6c4");
              paintBox(ctx, 0, 16, 4, 12, 4, "#473144");
              ctx.fillStyle = "#ffd1e5";
              ctx.fillRect(0, 30, 16, 2);
              paintBox(ctx, 16, 48, 4, 12, 4, "#473144");
              ctx.fillStyle = "#ffd1e5";
              ctx.fillRect(16, 62, 16, 2);
            }),
          },
          {
            id: "cyber",
            name: "Cyber Knight",
            defaultModel: "classic",
            canvas: createSkinCanvas((ctx) => {
              paintBox(ctx, 0, 0, 8, 8, 8, "#232836");
              ctx.fillStyle = "#00e5ff";
              ctx.fillRect(9, 11, 6, 2);
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(10, 11, 1, 1);
              ctx.fillStyle = "#3c4559";
              ctx.fillRect(32 + 8, 0, 8, 8);
              ctx.fillRect(32 + 8, 8, 8, 2);
              ctx.fillRect(32 + 24, 8, 8, 8);
              ctx.fillStyle = "#00e5ff";
              ctx.fillRect(32 + 8, 10, 1, 4);
              ctx.fillRect(32 + 15, 10, 1, 4);
              paintBox(ctx, 16, 16, 8, 12, 4, "#2a3040");
              ctx.fillStyle = "#00e5ff";
              ctx.fillRect(23, 22, 2, 3);
              paintBox(ctx, 16, 32, 8, 3, 4, "#414b63");
              paintBox(ctx, 40, 16, 4, 12, 4, "#363d52");
              ctx.fillStyle = "#00e5ff";
              ctx.fillRect(40, 27, 16, 1);
              paintBox(ctx, 32, 48, 4, 12, 4, "#363d52");
              ctx.fillStyle = "#00e5ff";
              ctx.fillRect(32, 59, 16, 1);
              paintBox(ctx, 0, 16, 4, 12, 4, "#1c212e");
              ctx.fillStyle = "#4f5d78";
              ctx.fillRect(0, 28, 16, 4);
              paintBox(ctx, 16, 48, 4, 12, 4, "#1c212e");
              ctx.fillStyle = "#4f5d78";
              ctx.fillRect(16, 60, 16, 4);
            }),
          },
          {
            id: "nether",
            name: "Nether Nomad",
            defaultModel: "classic",
            canvas: createSkinCanvas((ctx) => {
              addFace(ctx, 0, 0, "#d9a489", "#ff6b35", "#211418");
              ctx.fillStyle = "#d4af37";
              ctx.fillRect(32 + 8, 10, 8, 1);
              ctx.fillRect(32, 10, 8, 1);
              ctx.fillRect(32 + 16, 10, 8, 1);
              ctx.fillRect(32 + 24, 10, 8, 1);
              paintBox(ctx, 16, 16, 8, 12, 4, "#7a1f2b");
              ctx.fillStyle = "#d4af37";
              ctx.fillRect(23, 20, 2, 12);
              paintBox(ctx, 16, 32, 8, 3, 4, "#4d141c");
              paintBox(ctx, 40, 16, 4, 12, 4, "#7a1f2b");
              ctx.fillStyle = "#d4af37";
              ctx.fillRect(40, 27, 16, 1);
              paintBox(ctx, 32, 48, 4, 12, 4, "#7a1f2b");
              ctx.fillStyle = "#d4af37";
              ctx.fillRect(32, 59, 16, 1);
              paintBox(ctx, 0, 16, 4, 12, 4, "#292226");
              ctx.fillStyle = "#5c4033";
              ctx.fillRect(0, 29, 16, 3);
              paintBox(ctx, 16, 48, 4, 12, 4, "#292226");
              ctx.fillStyle = "#5c4033";
              ctx.fillRect(16, 61, 16, 3);
            }),
          },
        ];

        // ============================================================
        // 6. AUTHENTIC PROCEDURAL THREE.JS MINECRAFT CHARACTER
        // ============================================================
        function normalizeSkinCanvas(imgOrCanvas) {
          const c = document.createElement("canvas");
          c.width = 64;
          c.height = 64;
          const ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, 64, 64);

          const w = imgOrCanvas.width;
          const h = imgOrCanvas.height;

          if (w === 64 && h === 32) {
            ctx.drawImage(imgOrCanvas, 0, 0);
            const mirrorRect = (sx, sy, sw, sh, dx, dy) => {
              ctx.save();
              ctx.translate(dx + sw, dy);
              ctx.scale(-1, 1);
              ctx.drawImage(imgOrCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
              ctx.restore();
            };
            mirrorRect(4, 16, 4, 4, 20, 48);
            mirrorRect(8, 16, 4, 4, 24, 48);
            mirrorRect(0, 20, 4, 12, 24, 52);
            mirrorRect(4, 20, 4, 12, 20, 52);
            mirrorRect(8, 20, 4, 12, 16, 52);
            mirrorRect(12, 20, 4, 12, 28, 52);

            mirrorRect(44, 16, 4, 4, 36, 48);
            mirrorRect(48, 16, 4, 4, 40, 48);
            mirrorRect(40, 20, 4, 12, 40, 52);
            mirrorRect(44, 20, 4, 12, 36, 52);
            mirrorRect(48, 20, 4, 12, 32, 52);
            mirrorRect(52, 20, 4, 12, 44, 52);
          } else {
            ctx.drawImage(imgOrCanvas, 0, 0, 64, 64);
          }
          return c;
        }

        function setMinecraftBoxUVs(
          geometry,
          ox,
          oy,
          w,
          h,
          d,
          texW = 64,
          texH = 64,
        ) {
          const uvAttr = geometry.attributes.uv;
          const setFaceUV = (faceIndex, x, y, fw, fh) => {
            const u0 = x / texW;
            const u1 = (x + fw) / texW;
            const v0 = 1 - (y + fh) / texH;
            const v1 = 1 - y / texH;
            const base = faceIndex * 4;
            uvAttr.setXY(base + 0, u0, v1);
            uvAttr.setXY(base + 1, u1, v1);
            uvAttr.setXY(base + 2, u0, v0);
            uvAttr.setXY(base + 3, u1, v0);
          };
          setFaceUV(0, ox + d + w, oy + d, d, h);
          setFaceUV(1, ox, oy + d, d, h);
          setFaceUV(2, ox + d, oy, w, d);
          setFaceUV(3, ox + d + w, oy, w, d);
          setFaceUV(4, ox + d, oy + d, w, h);
          setFaceUV(5, ox + d + w + d, oy + d, w, h);
          uvAttr.needsUpdate = true;
        }

        function makeSkinPart(w, h, d, ox, oy, material, inflate = 0) {
          const geo = new THREE.BoxGeometry(
            w + inflate * 2,
            h + inflate * 2,
            d + inflate * 2,
          );
          setMinecraftBoxUVs(geo, ox, oy, w, h, d, 64, 64);
          const mesh = new THREE.Mesh(geo, material);
          mesh.castShadow = inflate === 0;
          mesh.receiveShadow = true;
          return mesh;
        }

        const playerState = {
          skinId: "frost",
          currentCanvas: normalizeSkinCanvas(PRESET_SKINS[0].canvas),
          modelType: "classic",
          layers: { hat: true, jacket: true, sleeves: true, pants: true },
          animation: "idle",
          nametag: "FrostWalker",
          rotationY: -0.32,
          targetRotationY: -0.32,
          showSnow: true,
        };

        const skinTexture = new THREE.CanvasTexture(playerState.currentCanvas);
        skinTexture.magFilter = THREE.NearestFilter;
        skinTexture.minFilter = THREE.NearestFilter;
        skinTexture.encoding = THREE.sRGBEncoding;

        charShaderUniforms = {
          uMap: { value: skinTexture },
          uTime: { value: 0 },
          uShaderStrength: { value: 1.0 },
          uRimIntensity: { value: 0.25 },
          uFirePos: { value: new THREE.Vector3(-1.0, 0.95, -1.5) },
          uSunDir: { value: new THREE.Vector3(-0.78, 0.25, 0.56).normalize() },
          uKeyDir: { value: new THREE.Vector3(-0.48, 0.62, 0.72).normalize() },
          uRimWarm: { value: new THREE.Color(0xff8e2b) },
          uRimCool: { value: new THREE.Color(0x120c08) },
          uAmbientTint: { value: new THREE.Color(0x05070d) },
        };

        function createCharacterShaderMaterial(isOverlay) {
          return new THREE.ShaderMaterial({
            uniforms: Object.assign({}, charShaderUniforms, {
              uIsOverlay: { value: isOverlay ? 1.0 : 0.0 },
            }),
            transparent: isOverlay,
            side: isOverlay ? THREE.DoubleSide : THREE.FrontSide,
            depthWrite: true,
            vertexShader: `
            uniform float uTime;
            uniform float uShaderStrength;
            uniform float uIsOverlay;
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;
            varying float vHeightNorm;

            void main() {
              vUv = uv;
              vec3 pos = position;
              vec4 baseWorld = modelMatrix * vec4(pos, 1.0);
              float hNorm = clamp(baseWorld.y / 2.0, 0.0, 1.0);
              vHeightNorm = hNorm;

              if (uShaderStrength > 0.01) {
                float swayAmt = uIsOverlay > 0.5 ? 0.022 : 0.010;
                float breathe = sin(uTime * 1.65) * 0.012 * smoothstep(0.32, 0.82, hNorm);
                pos.x += sin(uTime * 1.3 + baseWorld.y * 0.8) * swayAmt * hNorm * uShaderStrength;
                pos.z += (cos(uTime * 1.1 + baseWorld.x * 0.9) * swayAmt * 0.65 + breathe) * hNorm * uShaderStrength;
                pos += normal * breathe * 0.7 * uShaderStrength;
              }

              vec4 worldPos = modelMatrix * vec4(pos, 1.0);
              vWorldPos = worldPos.xyz;
              vWorldNormal = normalize(mat3(modelMatrix) * normal);
              gl_Position = projectionMatrix * viewMatrix * worldPos;
            }
          `,
            fragmentShader: `
            uniform sampler2D uMap;
            uniform float uTime;
            uniform float uShaderStrength;
            uniform float uRimIntensity;
            uniform float uIsOverlay;
            uniform vec3 uFirePos;
            uniform vec3 uSunDir;
            uniform vec3 uKeyDir;
            uniform vec3 uRimWarm;
            uniform vec3 uRimCool;
            uniform vec3 uAmbientTint;

            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;
            varying float vHeightNorm;

            void main() {
              vec4 tex = texture2D(uMap, vUv);
              if (uIsOverlay > 0.5 && tex.a < 0.5) discard;

              vec3 N = normalize(vWorldNormal);
              vec3 V = normalize(cameraPosition - vWorldPos);

              vec3 toFire = uFirePos - vWorldPos;
              float fireDist = length(toFire);
              vec3 L = toFire / max(fireDist, 0.001);
              float flicker = 0.92 + 0.06 * sin(uTime * 11.0) + 0.04 * cos(uTime * 17.5);
              float atten = flicker / (1.0 + 0.14 * fireDist + 0.09 * fireDist * fireDist);
              float fireDiff = max(dot(N, L), 0.0) * 0.85 + 0.15;
              float verticalAO = mix(0.78, 1.05, vHeightNorm);
              float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 3.0);

              vec3 ambient = tex.rgb * vec3(0.05, 0.065, 0.11);
              vec3 fireLight = tex.rgb * uRimWarm * (fireDiff * atten * 3.6);
              vec3 flatLit = ambient + fireLight;

              vec3 lit = ambient * verticalAO + fireLight * verticalAO;
              lit += uRimWarm * fresnel * max(dot(N, L), 0.0) * atten * 0.9 * uRimIntensity;

              vec3 H = normalize(L + V);
              float spec = pow(max(dot(N, H), 0.0), 22.0) * atten * 0.18;
              lit += uRimWarm * spec;

              vec3 finalColor = mix(flatLit, lit, uShaderStrength);
              gl_FragColor = vec4(finalColor, tex.a);
            }
          `,
          });
        }

        const shaderState = { enabled: true, rimIntensity: 0.85 };
        const baseSkinMat = createCharacterShaderMaterial(false);
        const overlaySkinMat = createCharacterShaderMaterial(true);

        const playerRoot = new THREE.Group();
        const playerScale = 1 / 16; // TRUE Minecraft scale: 32px tall = EXACTLY 2.0 blocks!
        playerRoot.scale.setScalar(playerScale);
        playerRoot.position.set(1.32, 0.0, 0.55);
        scene.add(playerRoot);

        let parts = {};
        function buildPlayerModel(modelType) {
          while (playerRoot.children.length > 0) {
            const child = playerRoot.children.pop();
            if (child.traverse) {
              child.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
              });
            }
          }

          const isSlim = modelType === "slim";
          const armW = isSlim ? 3 : 4;
          const armOffsetX = 4 + armW / 2;

          const headPivot = new THREE.Group();
          headPivot.rotation.order = "YXZ";
          headPivot.position.set(0, 24, 0);
          const headInner = makeSkinPart(8, 8, 8, 0, 0, baseSkinMat, 0);
          headInner.position.set(0, 4, 0);
          const headOuter = makeSkinPart(8, 8, 8, 32, 0, overlaySkinMat, 0.5);
          headOuter.position.set(0, 4, 0);
          headPivot.add(headInner, headOuter);
          playerRoot.add(headPivot);

          const bodyGroup = new THREE.Group();
          bodyGroup.position.set(0, 18, 0);
          const bodyInner = makeSkinPart(8, 12, 4, 16, 16, baseSkinMat, 0);
          const bodyOuter = makeSkinPart(
            8,
            12,
            4,
            16,
            32,
            overlaySkinMat,
            0.25,
          );
          bodyGroup.add(bodyInner, bodyOuter);
          playerRoot.add(bodyGroup);

          const rightArmPivot = new THREE.Group();
          rightArmPivot.position.set(-armOffsetX, 22, 0);
          const rightArmInner = makeSkinPart(
            armW,
            12,
            4,
            40,
            16,
            baseSkinMat,
            0,
          );
          rightArmInner.position.set(0, -4, 0);
          const rightArmOuter = makeSkinPart(
            armW,
            12,
            4,
            40,
            32,
            overlaySkinMat,
            0.25,
          );
          rightArmOuter.position.set(0, -4, 0);
          rightArmPivot.add(rightArmInner, rightArmOuter);
          playerRoot.add(rightArmPivot);

          const leftArmPivot = new THREE.Group();
          leftArmPivot.position.set(armOffsetX, 22, 0);
          const leftArmInner = makeSkinPart(
            armW,
            12,
            4,
            32,
            48,
            baseSkinMat,
            0,
          );
          leftArmInner.position.set(0, -4, 0);
          const leftArmOuter = makeSkinPart(
            armW,
            12,
            4,
            48,
            48,
            overlaySkinMat,
            0.25,
          );
          leftArmOuter.position.set(0, -4, 0);
          leftArmPivot.add(leftArmInner, leftArmOuter);
          playerRoot.add(leftArmPivot);

          const rightLegPivot = new THREE.Group();
          rightLegPivot.position.set(-2, 12, 0);
          const rightLegInner = makeSkinPart(4, 12, 4, 0, 16, baseSkinMat, 0);
          rightLegInner.position.set(0, -6, 0);
          const rightLegOuter = makeSkinPart(
            4,
            12,
            4,
            0,
            32,
            overlaySkinMat,
            0.25,
          );
          rightLegOuter.position.set(0, -6, 0);
          rightLegPivot.add(rightLegInner, rightLegOuter);
          playerRoot.add(rightLegPivot);

          const leftLegPivot = new THREE.Group();
          leftLegPivot.position.set(2, 12, 0);
          const leftLegInner = makeSkinPart(4, 12, 4, 16, 48, baseSkinMat, 0);
          leftLegInner.position.set(0, -6, 0);
          const leftLegOuter = makeSkinPart(
            4,
            12,
            4,
            0,
            48,
            overlaySkinMat,
            0.25,
          );
          leftLegOuter.position.set(0, -6, 0);
          leftLegPivot.add(leftLegInner, leftLegOuter);
          playerRoot.add(leftLegPivot);

          parts = {
            headPivot,
            headOuter,
            bodyGroup,
            bodyOuter,
            rightArmPivot,
            rightArmOuter,
            leftArmPivot,
            leftArmOuter,
            rightLegPivot,
            rightLegOuter,
            leftLegPivot,
            leftLegOuter,
          };
          applyLayerVisibility();
        }

        function applyLayerVisibility() {
          if (!parts.headOuter) return;
          parts.headOuter.visible = playerState.layers.hat;
          parts.bodyOuter.visible = playerState.layers.jacket;
          parts.rightArmOuter.visible = playerState.layers.sleeves;
          parts.leftArmOuter.visible = playerState.layers.sleeves;
          parts.rightLegOuter.visible = playerState.layers.pants;
          parts.leftLegOuter.visible = playerState.layers.pants;
        }

        function applySkinCanvas(newCanvas) {
          playerState.currentCanvas = normalizeSkinCanvas(newCanvas);
          skinTexture.image = playerState.currentCanvas;
          skinTexture.needsUpdate = true;
        }

        buildPlayerModel(playerState.modelType);

        // ============================================================
        // 7. CAMERA CLOSE-UP PRESETS & RESPONSIVE LAYOUT
        // ============================================================
        // Careful framing shifts look targets slightly right so each 3D prop rests left-of-center,
        // keeping the 4 category cards on the right clear and unobstructed!
        const CAMERA_PRESETS = {
          portrait: {
            id: "portrait",
            badge: "📷 PORTRAIT • KARAKTER",
            badgeClass: "",
            accent: "#4ee6c8",
            titleMain: "CHOOSE",
            titleAccent: "YOUR PATH.",
            sub: "Jelajahi fitur Wakanda SMP — arahkan kursor atau klik kartu di kanan untuk close-up 3D.",
            pos: new THREE.Vector3(0.0, 1.55, 5.2),
            target: new THREE.Vector3(0.18, 1.15, 0.0),
            parallaxPos: 0.28,
            parallaxLook: 0.12,
          },
          ranks: {
            id: "ranks",
            badge: "🔥 CLOSE-UP • 3D CAMPFIRE",
            badgeClass: "is-campfire",
            accent: "#ff9c42",
            titleMain: "RANKS",
            titleAccent: "CAMPFIRE.",
            sub: "Dapatkan prefix eksklusif, kuota sethome tambahan, dan aura Survival di sekitar api unggun Wakanda SMP.",
            pos: new THREE.Vector3(0.68, 1.24, 0.58),
            target: new THREE.Vector3(-0.74, 0.52, -1.68),
            parallaxPos: 0.18,
            parallaxLook: 0.06,
          },
          vaults: {
            id: "vaults",
            badge: "🧰 CLOSE-UP • VAULT CHEST",
            badgeClass: "is-vault",
            accent: "#63d9ff",
            titleMain: "PLAYER",
            titleAccent: "VAULTS.",
            sub: "Simpan item berharga lintas lokasi dengan aman melalui peti penyimpanan pribadi (/pv) yang terenkripsi.",
            pos: new THREE.Vector3(0.86, 1.18, 1.22),
            target: new THREE.Vector3(1.86, 0.44, -0.7),
            parallaxPos: 0.14,
            parallaxLook: 0.05,
          },
          commands: {
            id: "commands",
            badge: "🛠 CLOSE-UP • CRAFTING TABLE",
            badgeClass: "is-table",
            accent: "#e9c46a",
            titleMain: "IN-GAME",
            titleAccent: "COMMANDS.",
            sub: "Akses utilitas cepat seperti /home, /tpa, /warp, /back, dan /craft untuk kemudahan petualanganmu.",
            pos: new THREE.Vector3(-0.46, 1.66, -2.06),
            target: new THREE.Vector3(-1.74, 0.56, -4.18),
            parallaxPos: 0.16,
            parallaxLook: 0.05,
          },
          keys: {
            id: "keys",
            badge: "🎁 CLOSE-UP • CHRISTMAS CRATE",
            badgeClass: "is-tent",
            accent: "#ff7b8a",
            titleMain: "CHRISTMAS",
            titleAccent: "CRATE.",
            sub: "Buka peti hadiah spesial Natal di perkemahan untuk memperoleh gear langka, kosmetik musiman, dan item koleksi eksklusif.",
            pos: new THREE.Vector3(-2.82, 1.48, -2.62),
            target: new THREE.Vector3(-3.68, 0.92, -5.95),
            parallaxPos: 0.2,
            parallaxLook: 0.06,
          },
        };

        const PATH_DETAILS = {
          ranks: {
            title: "👑 Ranks — Wakanda SMP",
            desc: "Prefix eksklusif di chat & tablist, batas /sethome lebih banyak, akses warna nick, dan benefit harian di server.",
            items: [
              "/nick & prefix kustom",
              "Hingga 12 slot /sethome",
              "Prioritas antrean server",
              "Bonus claim block mingguan",
            ],
          },
          vaults: {
            title: "📦 Player Vaults",
            desc: "Penyimpanan cloud pribadi anti-raid yang bisa dibuka kapan saja selama petualangan survivalmu.",
            items: [
              "Perintah cepat /pv 1 - /pv 5",
              "Aman dari ledakan creeper & grief",
              "Sinkron otomatis antar server",
              "Kapasitas 54 slot per vault",
            ],
          },
          commands: {
            title: "⌨ In-Game Commands",
            desc: "Daftar perintah utilitas praktis untuk bermain bersama teman tanpa ribet di Wakanda SMP.",
            items: [
              "/tpa <nama> — Teleport ke teman",
              "/home & /sethome — Rumah pribadi",
              "/warp spawn — Kembali ke camp",
              "/back — Balik ke lokasi terakhir",
            ],
          },
          keys: {
            title: "🎁 Christmas Crate",
            desc: "Peti hadiah edisi liburan Natal dengan koleksi gear eksklusif dan kosmetik terbatas di area Tenda Camp Wakanda SMP.",
            items: [
              "Santa Armor Set (Limited)",
              "Candy Cane Sword Skin",
              "Snowglobe Particle Aura",
              "Mystery Festive Bundle",
            ],
          },
        };

        const camState = {
          hoveredId: null,
          lockedId: null,
          currentPos: new THREE.Vector3(0.0, 1.55, 5.2),
          currentTarget: new THREE.Vector3(0.18, 1.15, 0.0),
          desiredPos: new THREE.Vector3(0.0, 1.55, 5.2),
          desiredTarget: new THREE.Vector3(0.18, 1.15, 0.0),
          lastUiId: null,
        };

        function getActiveCamId(scrollProgress) {
          if (scrollProgress < 0.56) return "portrait";
          return camState.hoveredId || camState.lockedId || "portrait";
        }

        const pathUiEl = document.getElementById("path-ui");
        const pathBadgeEl = document.getElementById("path-cam-badge");
        const pathHeadingBox = document.getElementById("path-heading-box");
        const pathHeadingMain = document.getElementById("path-heading-main");
        const pathSubEl = document.getElementById("path-sub");
        const pathActionsEl = document.getElementById("path-actions");
        const pathCards = Array.from(document.querySelectorAll(".path-card"));

        // Shared Path UI visibility & scroll activity flags
        let pathUiInteractive = false;
        let pathAlphaCurrent = 0;
        let lastRawScrollChangeMs = 0;

        // Safe Matrix Scramble controller: cancels previous timers whenever target text changes
        const MATRIX_GLYPHS =
          "アイウエオカキクケコサシスセソ0123456789ABCDEF";
        const scrambleState = new WeakMap();

        function cancelScramble(el) {
          if (!el) return;
          const prev = scrambleState.get(el);
          if (prev) {
            clearInterval(prev.timer);
            scrambleState.delete(el);
          }
        }

        function scrambleText(el, txt, duration = 500) {
          if (!el || !txt) return;
          const prev = scrambleState.get(el);
          const now = performance.now();
          const isLine = el.classList.contains("glitch-line");

          const apply = (out) => {
            if (isLine) {
              if (el.firstChild && el.firstChild.nodeType === 3) {
                el.firstChild.textContent = out;
              } else {
                el.textContent = out;
              }
              el.dataset.text = out;
            } else {
              el.textContent = out;
            }
          };

          // Extend only if target string matches; otherwise cancel stale timer immediately
          if (prev && prev.txt === txt) {
            prev.endAt = Math.max(prev.endAt, now + duration);
            return;
          }
          if (prev) {
            cancelScramble(el);
          }

          const start = now;
          const endAt = now + duration;
          const chars = Array.from(txt);
          const st = { endAt, txt };
          scrambleState.set(el, st);

          st.timer = setInterval(() => {
            if (modalBackdrop.classList.contains("open")) return;
            const tNow = performance.now();
            const p =
              1 -
              Math.max(0, st.endAt - tNow) / Math.max(1, st.endAt - start);
            const done = Math.floor(chars.length * Math.min(1, p));
            let out = chars.slice(0, done).join("");
            for (let i = done; i < chars.length; i++) {
              out +=
                chars[i] === " " || chars[i].codePointAt(0) > 0xffff
                  ? chars[i]
                  : MATRIX_GLYPHS[
                      (Math.random() * MATRIX_GLYPHS.length) | 0
                    ];
            }
            apply(out);
            if (tNow >= st.endAt) {
              cancelScramble(el);
              apply(txt);
            }
          }, 40);
        }

        function scrambleHeadingLines(preset, duration = 420) {
          const lines = pathHeadingMain.querySelectorAll(".glitch-line");
          if (lines.length < 2) return;
          scrambleText(lines[0], preset.titleMain, duration);
          scrambleText(lines[1], preset.titleAccent, duration);
        }

        function scramblePresetTexts(preset, duration = 520) {
          scrambleHeadingLines(preset, duration);
          scrambleText(pathBadgeEl, preset.badge, duration * 0.8);
          scrambleText(pathSubEl, preset.sub, duration * 1.15);
        }

        // Single source of truth for bottom-left Path UI card & right category highlights
        function syncPathUI(activeId) {
          const shouldShowActions = activeId !== "portrait";
          if (
            camState.lastUiId === activeId &&
            pathActionsEl.classList.contains("visible") === shouldShowActions
          ) {
            return;
          }
          camState.lastUiId = activeId;
          const preset = CAMERA_PRESETS[activeId] || CAMERA_PRESETS.portrait;

          // Cancel every active scramble timer before updating DOM elements
          cancelScramble(pathBadgeEl);
          cancelScramble(pathSubEl);
          pathHeadingMain
            .querySelectorAll(".glitch-line")
            .forEach(cancelScramble);

          pathBadgeEl.textContent = preset.badge;
          pathBadgeEl.className =
            "path-cam-badge" +
            (preset.badgeClass ? " " + preset.badgeClass : "");
          pathHeadingBox.style.borderLeftColor = preset.accent;

          pathHeadingMain.setAttribute(
            "aria-label",
            `${preset.titleMain} ${preset.titleAccent}`,
          );
          pathHeadingMain.innerHTML = `<span class="glitch-line" aria-hidden="true" data-text="${preset.titleMain}">${preset.titleMain}</span><span class="path-heading-accent glitch-line" aria-hidden="true" data-text="${preset.titleAccent}" style="color:${preset.accent}">${preset.titleAccent}</span>`;
          pathSubEl.textContent = preset.sub;
          pathSubEl.setAttribute("aria-label", preset.sub);
          pathActionsEl.classList.toggle("visible", shouldShowActions);

          pathCards.forEach((card) => {
            const isMatch = card.dataset.path === activeId;
            card.classList.toggle("active-cam", isMatch);
            card.setAttribute("aria-selected", String(isMatch));
          });

          // Trigger scramble animation only when Path UI is actually visible
          if (pathAlphaCurrent > 0.05) {
            scramblePresetTexts(preset, 520);
          }
        }

        const playerBasePos = { x: 1.32, z: 0.55 };
        function updateResponsiveLayout() {
          const w = window.innerWidth;
          const h = window.innerHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2),
          );
          renderer.setSize(w, h);

          const isNarrow = w < 640;
          const px = isNarrow ? 0.72 : w < 960 ? 1.05 : 1.32;
          const pz = isNarrow ? 0.35 : 0.55;
          playerBasePos.x = px;
          playerBasePos.z = pz;
          pedestalGroup.position.set(px, 0.0, pz);
        }
        window.addEventListener("resize", updateResponsiveLayout);
        updateResponsiveLayout();

        // Mouse / touch tracking for head look & drag-to-rotate
        let isDragging = false;
        let lastX = 0;
        let pointerNDC = { x: 0, y: 0 };
        let smoothPointer = { x: 0, y: 0 };

        function resetPointerAndHover() {
          pointerNDC.x = 0;
          pointerNDC.y = 0;
          camState.hoveredId = null;
        }
        window.addEventListener("pointerleave", resetPointerAndHover);
        document.documentElement.addEventListener(
          "mouseleave",
          resetPointerAndHover,
        );
        window.addEventListener("blur", resetPointerAndHover);

        canvas.addEventListener("pointerdown", (e) => {
          isDragging = true;
          lastX = e.clientX;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch (_) {}
        });
        canvas.addEventListener("pointermove", (e) => {
          const rect = canvas.getBoundingClientRect();
          pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

          if (isDragging) {
            const dx = e.clientX - lastX;
            lastX = e.clientX;
            playerState.targetRotationY += dx * 0.012;
          }
        });
        window.addEventListener("pointermove", (e) => {
          pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
          pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });
        window.addEventListener("pointerup", () => {
          isDragging = false;
        });

        // Stable raycasted head-look helper:
        // Uses a fixed head center in playerRoot space & places lookPlane in front of the eyes
        // so angles remain natural without snapping, diagonal roll illusion, or scarf clipping.
        const lookRaycaster = new THREE.Raycaster();
        const eyeWorldVec = new THREE.Vector3();
        const lookPlane = new THREE.Plane();
        const lookPlaneOrigin = new THREE.Vector3();
        const lookTargetWorld = new THREE.Vector3();
        const lookDirLocal = new THREE.Vector3();
        const camForward = new THREE.Vector3();
        const lookPlaneNormal = new THREE.Vector3();
        const invPlayerQuat = new THREE.Quaternion();
        const lookPointerVec = new THREE.Vector2();

        function computePreciseHeadAngles(maxYaw = 0.62, maxPitch = 0.30) {
          if (!parts.headPivot) return { yaw: 0, pitch: 0 };

          // Fixed head center in playerRoot space (avoids feedback loop from headPivot rotation)
          eyeWorldVec.set(0, 28, 0);
          playerRoot.localToWorld(eyeWorldVec);

          // Place target plane strictly between character eyes and camera
          camera.getWorldDirection(camForward);
          const camDist = camera.position.distanceTo(eyeWorldVec);
          const lookDist = THREE.MathUtils.clamp(camDist * 0.45, 0.85, 2.8);
          lookPlaneNormal.copy(camForward).negate();
          lookPlaneOrigin
            .copy(eyeWorldVec)
            .addScaledVector(lookPlaneNormal, lookDist);
          lookPlane.setFromNormalAndCoplanarPoint(
            lookPlaneNormal,
            lookPlaneOrigin,
          );

          lookPointerVec.set(pointerNDC.x, pointerNDC.y);
          lookRaycaster.setFromCamera(lookPointerVec, camera);
          const hit = lookRaycaster.ray.intersectPlane(
            lookPlane,
            lookTargetWorld,
          );
          if (!hit) return { yaw: 0, pitch: 0 };

          lookDirLocal.copy(lookTargetWorld).sub(eyeWorldVec).normalize();
          playerRoot.getWorldQuaternion(invPlayerQuat);
          invPlayerQuat.invert();
          lookDirLocal.applyQuaternion(invPlayerQuat);

          // Prevent snapping behind character head
          if (lookDirLocal.z < 0.05) return { yaw: 0, pitch: 0 };

          const yaw = THREE.MathUtils.clamp(
            Math.atan2(lookDirLocal.x, Math.max(0.05, lookDirLocal.z)),
            -maxYaw,
            maxYaw,
          );

          // Attenuate vertical pitch near max yaw so the head stays upright and clears the scarf/shoulders
          const yawRatio = Math.abs(yaw) / Math.max(0.001, maxYaw);
          const effMaxPitch = maxPitch * (1 - 0.28 * yawRatio * yawRatio);
          const horizDist = Math.hypot(lookDirLocal.x, lookDirLocal.z);
          let pitch = -Math.atan2(lookDirLocal.y, Math.max(0.05, horizDist));
          // Slightly tighter downward clamp so chin does not clip into red scarf
          const downLimit = effMaxPitch * 0.82;
          pitch = THREE.MathUtils.clamp(pitch, -effMaxPitch, downLimit);

          return { yaw, pitch };
        }

        // Scroll progress helper driving smooth 3D character choreography
        let smoothScroll = 0;
        let lastScrollScramble = 0;
        let prevRawScroll = 0;
        function getRawScrollProgress() {
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight,
          );
          return THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
        }

        // Smooth scroll helper button at bottom of hero view
        document
          .getElementById("btn-scroll-cue")
          .addEventListener("click", () => {
            playClick(500);
            const maxScroll = Math.max(
              0,
              document.documentElement.scrollHeight - window.innerHeight,
            );
            window.scrollTo({ top: maxScroll, behavior: "smooth" });
          });

        // Build Wakanda SMP animated letter spans (Northbound-style hover physics)
        const heroLetters = [];
        function populateWakandaRow(containerId, text, extraClass = "") {
          const row = document.getElementById(containerId);
          for (const ch of text) {
            if (ch === " ") {
              const sp = document.createElement("span");
              sp.className = "hero-space";
              row.appendChild(sp);
            } else {
              const span = document.createElement("span");
              span.className = `hero-letter ${extraClass}`.trim();
              span.textContent = ch;
              row.appendChild(span);
              heroLetters.push(span);
            }
          }
        }
        populateWakandaRow("wakanda-row-1", "WAKANDA");
        populateWakandaRow("wakanda-row-2", "SMP SERVER", "smp-word");

        window.addEventListener("pointermove", (e) => {
          const mx = e.clientX;
          const my = e.clientY;
          for (let i = 0; i < heroLetters.length; i++) {
            const el = heroLetters[i];
            const rect = el.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            const dx = mx - cx;
            const dy = my - cy;
            const dist = Math.hypot(dx, dy);
            const radius = 120;
            if (dist < radius) {
              const strength = 1 - dist / radius;
              const lift = -strength * 14;
              const tilt =
                THREE.MathUtils.clamp(-dx * 0.08, -10, 10) * strength;
              const scale = 1 + strength * 0.16;
              el.style.transform = `translateY(${lift.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${scale.toFixed(2)})`;
              el.classList.toggle("lit", strength > 0.35);
            } else {
              el.style.transform = "";
              el.classList.remove("lit");
            }
          }
        });

        // ============================================================
        // 8. UI WIRING, PRESET THUMBNAILS, DRESSING ROOM & MODALS
        // ============================================================
        const dressingDrawer = document.getElementById("dressing-drawer");
        const menuColumn = document.getElementById("menu-column");
        const nametagEl = document.getElementById("nametag");
        const modalBackdrop = document.getElementById("modal-backdrop");
        const modalTitle = document.getElementById("modal-title");
        const modalBody = document.getElementById("modal-body");

        function renderHeadThumbnail(skinCanvas, targetCanvas) {
          const ctx = targetCanvas.getContext("2d");
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
          ctx.drawImage(skinCanvas, 8, 8, 8, 8, 4, 4, 40, 40);
          ctx.drawImage(skinCanvas, 40, 8, 8, 8, 2, 2, 44, 44);
        }

        const presetGrid = document.getElementById("preset-grid");
        function buildPresetCards() {
          presetGrid.innerHTML = "";
          PRESET_SKINS.forEach((preset) => {
            const btn = document.createElement("button");
            btn.className =
              "skin-card" + (playerState.skinId === preset.id ? " active" : "");
            btn.dataset.skinId = preset.id;
            const thumb = document.createElement("canvas");
            thumb.width = 48;
            thumb.height = 48;
            thumb.className = "skin-preview-canvas";
            renderHeadThumbnail(preset.canvas, thumb);
            const label = document.createElement("span");
            label.textContent = preset.name;
            btn.append(thumb, label);
            btn.addEventListener("click", () => {
              playClick(480);
              playerState.skinId = preset.id;
              applySkinCanvas(preset.canvas);
              setArmModel(preset.defaultModel);
              updatePresetActiveUI();
              showToast(`Skin "${preset.name}" dipasang!`);
            });
            presetGrid.appendChild(btn);
          });
        }

        function updatePresetActiveUI() {
          presetGrid.querySelectorAll(".skin-card").forEach((c) => {
            c.classList.toggle("active", c.dataset.skinId === playerState.skinId);
          });
        }

        buildPresetCards();

        // Dressing Room open/close
        function openDressingRoom() {
          playClick(440);
          camState.hoveredId = null;
          camState.lockedId = null;
          if (getRawScrollProgress() > 0.08) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          dressingDrawer.classList.add("open");
          menuColumn.classList.add("hidden");
        }
        function closeDressingRoom() {
          playClick(340);
          dressingDrawer.classList.remove("open");
          menuColumn.classList.remove("hidden");
        }
        document
          .getElementById("btn-dressing")
          .addEventListener("click", openDressingRoom);
        document
          .getElementById("close-dressing")
          .addEventListener("click", closeDressingRoom);

        // Nametag input
        document
          .getElementById("input-nametag")
          .addEventListener("input", (e) => {
            const val = e.target.value.trim() || "Player";
            playerState.nametag = val;
            nametagEl.textContent = val;
          });

        // Skin PNG Upload & Drag-and-Drop
        function handleSkinFile(file) {
          if (!file || !file.type.includes("png")) {
            showToast("Pilih file skin berformat .PNG!");
            return;
          }
          const reader = new FileReader();
          reader.onload = (evt) => {
            const img = new Image();
            img.onload = () => {
              if (
                !(
                  (img.width === 64 && img.height === 64) ||
                  (img.width === 64 && img.height === 32)
                )
              ) {
                showToast(
                  `Ukuran PNG (${img.width}x${img.height}) tidak standar; dicoba otomatis.`,
                );
              }
              playerState.skinId = "custom";
              applySkinCanvas(img);
              updatePresetActiveUI();
              playClick(620);
              showToast(`Skin "${file.name}" berhasil dimuat!`);
            };
            img.onerror = () => showToast("Gagal membaca gambar skin.");
            img.src = evt.target.result;
          };
          reader.readAsDataURL(file);
        }

        const fileInput = document.getElementById("skin-file-input");
        fileInput.addEventListener("change", (e) => {
          handleSkinFile(e.target.files[0]);
          fileInput.value = "";
        });

        const dropzone = document.getElementById("skin-dropzone");
        ["dragenter", "dragover"].forEach((ev) => {
          dropzone.addEventListener(ev, (e) => {
            e.preventDefault();
            dropzone.classList.add("dragover");
          });
        });
        ["dragleave", "drop"].forEach((ev) => {
          dropzone.addEventListener(ev, (e) => {
            e.preventDefault();
            dropzone.classList.remove("dragover");
          });
        });
        dropzone.addEventListener("drop", (e) => {
          const f = e.dataTransfer.files[0];
          handleSkinFile(f);
        });

        // Download active PNG
        document
          .getElementById("btn-download-skin")
          .addEventListener("click", () => {
            playClick(520);
            const url = playerState.currentCanvas.toDataURL("image/png");
            const a = document.createElement("a");
            a.href = url;
            a.download = `${playerState.nametag.replace(/\s+/g, "_")}_skin.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            showToast("File PNG skin diunduh!");
          });

        document
          .getElementById("btn-reset-rot")
          .addEventListener("click", () => {
            playClick(420);
            playerState.targetRotationY = -0.32;
            showToast("Posisi karakter direset.");
          });

        // Arm model toggle
        function setArmModel(type) {
          playerState.modelType = type;
          document
            .getElementById("btn-model-classic")
            .classList.toggle("active", type === "classic");
          document
            .getElementById("btn-model-slim")
            .classList.toggle("active", type === "slim");
          buildPlayerModel(type);
        }
        document
          .getElementById("btn-model-classic")
          .addEventListener("click", () => {
            playClick(460);
            setArmModel("classic");
            showToast("Model Classic (4px) aktif.");
          });
        document
          .getElementById("btn-model-slim")
          .addEventListener("click", () => {
            playClick(460);
            setArmModel("slim");
            showToast("Model Slim (3px) aktif.");
          });

        // Outer skin layers toggle
        function syncLayerButtons() {
          ["hat", "jacket", "sleeves", "pants"].forEach((k) => {
            document
              .getElementById("layer-" + k)
              .classList.toggle("active", playerState.layers[k]);
          });
          const allOn = Object.values(playerState.layers).every(Boolean);
          document
            .getElementById("layer-all")
            .classList.toggle("active", allOn);
        }
        ["hat", "jacket", "sleeves", "pants"].forEach((k) => {
          document.getElementById("layer-" + k).addEventListener("click", () => {
            playClick(450);
            playerState.layers[k] = !playerState.layers[k];
            applyLayerVisibility();
            syncLayerButtons();
          });
        });
        document.getElementById("layer-all").addEventListener("click", () => {
          playClick(480);
          const allOn = Object.values(playerState.layers).every(Boolean);
          const next = !allOn;
          Object.keys(playerState.layers).forEach((k) => {
            playerState.layers[k] = next;
          });
          applyLayerVisibility();
          syncLayerButtons();
        });

        // Animations
        document.querySelectorAll(".anim-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            playClick(470);
            playerState.animation = btn.dataset.anim;
            document
              .querySelectorAll(".anim-btn")
              .forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
          });
        });

        // Modal helpers
        function openModal(title, htmlContent) {
          playClick(440);
          modalTitle.textContent = title;
          modalBody.innerHTML = htmlContent;
          modalBackdrop.classList.add("open");
          document.body.classList.add("modal-open");
        }
        function closeModal() {
          playClick(340);
          modalBackdrop.classList.remove("open");
          document.body.classList.remove("modal-open");
        }
        document
          .getElementById("close-modal")
          .addEventListener("click", closeModal);
        modalBackdrop.addEventListener("click", (e) => {
          if (e.target === modalBackdrop) closeModal();
        });

        function openPathDetailModal(pathId) {
          const info = PATH_DETAILS[pathId];
          if (!info) return;
          openModal(
            info.title,
            `
          <p style="margin:0; font-size:12px; color:#d1d5db; line-height:1.55;">${info.desc}</p>
          <div style="display:flex; flex-direction:column; gap:7px; margin-top:4px;">
            ${info.items
              .map(
                (item) => `
              <div class="list-item" style="padding:8px 10px;">
                <span style="font-size:12px; color:#4ee6c8; font-weight:700;">▸ ${item}</span>
              </div>
            `,
              )
              .join("")}
          </div>
          <div style="display:flex; gap:8px; margin-top:6px;">
            <button class="mc-btn mc-btn-green" style="height:38px; flex:1;" onclick="document.getElementById('close-modal').click()">Mengerti</button>
          </div>
        `,
          );
        }

        // Category Card hover & click -> 3D Close-Up Camera Glide!
        const canHover = window.matchMedia(
          "(hover: hover) and (pointer: fine)",
        ).matches;

        pathCards.forEach((card) => {
          const pathId = card.dataset.path;
          const titleEl = card.querySelector(".path-card-title");
          if (titleEl && !titleEl.dataset.text) {
            titleEl.dataset.text = titleEl.textContent.trim();
          }

          if (canHover) {
            card.addEventListener("mouseenter", () => {
              const drOpen = dressingDrawer.classList.contains("open");
              const isScrolling =
                performance.now() - lastRawScrollChangeMs < 220;
              // Guard against accidental hover while scrolling or when Path UI is inactive
              if (drOpen || isScrolling || !pathUiInteractive) return;
              camState.hoveredId = pathId;
              if (titleEl) {
                scrambleText(titleEl, titleEl.dataset.text, 220);
              }
            });
            card.addEventListener("mouseleave", () => {
              if (camState.hoveredId === pathId) {
                camState.hoveredId = null;
              }
            });
          }

          card.addEventListener("click", () => {
            if (!pathUiInteractive) return;
            playClick(540);
            if (camState.lockedId === pathId) {
              openPathDetailModal(pathId);
            } else {
              camState.lockedId = pathId;
              camState.hoveredId = null;
              const info = PATH_DETAILS[pathId];
              showToast(
                `${info.title} — klik lagi atau "Lihat Detail" untuk info lengkap.`,
              );
            }
          });
        });

        document
          .getElementById("btn-path-detail")
          .addEventListener("click", () => {
            const active = camState.lockedId || camState.hoveredId;
            if (active && active !== "portrait") {
              openPathDetailModal(active);
            }
          });

        document
          .getElementById("btn-path-reset")
          .addEventListener("click", () => {
            playClick(380);
            camState.lockedId = null;
            camState.hoveredId = null;
            syncPathUI("portrait");
            showToast("Kamera kembali ke karakter.");
          });

        // Play / Realms / Marketplace / Settings / Inbox / Social buttons
        document.getElementById("btn-play").addEventListener("click", () => {
          playClick(480);
          showToast("Play — Fitur segera hadir");
        });

        document.getElementById("btn-realms").addEventListener("click", () => {
          playClick(460);
          showToast("Realms — Fitur segera hadir");
        });

        document
          .getElementById("btn-marketplace")
          .addEventListener("click", () => {
            playClick(460);
            showToast("Marketplace — Fitur segera hadir");
          });

        document
          .getElementById("btn-settings")
          .addEventListener("click", () => {
            openModal(
              "⚙ Settings",
              `
          <div class="list-item">
            <div><div class="list-item-title">Suara Klik UI (Web Audio)</div><div class="list-item-sub">Efek suara retro tombol Minecraft</div></div>
            <button id="toggle-sfx" class="toggle-btn ${audioCtxState.enabled ? "active" : ""}" style="min-width:72px;">${audioCtxState.enabled ? "ON" : "OFF"}</button>
          </div>
          <div class="list-item">
            <div><div class="list-item-title">Custom GLSL Shader Karakter</div><div class="list-item-sub">Rim light hangat + ambient occlusion + cloth sway</div></div>
            <button id="toggle-shader" class="toggle-btn ${shaderState.enabled ? "active" : ""}" style="min-width:72px;">${shaderState.enabled ? "ON" : "OFF"}</button>
          </div>
          <div class="list-item">
            <div><div class="list-item-title">Kunang-Kunang Hutan</div><div class="list-item-sub">Partikel cahaya malam di sekitar perkemahan</div></div>
            <button id="toggle-snow" class="toggle-btn ${playerState.showSnow ? "active" : ""}" style="min-width:72px;">${playerState.showSnow ? "ON" : "OFF"}</button>
          </div>
          <div class="list-item">
            <div><div class="list-item-title">Reset Sudut Karakter</div><div class="list-item-sub">Kembalikan rotasi menghadap menu</div></div>
            <button id="modal-reset-char" class="mc-btn" style="height:32px;font-size:11px;">Reset</button>
          </div>
        `,
            );
            document
              .getElementById("toggle-sfx")
              .addEventListener("click", (e) => {
                audioCtxState.enabled = !audioCtxState.enabled;
                e.target.textContent = audioCtxState.enabled ? "ON" : "OFF";
                e.target.classList.toggle("active", audioCtxState.enabled);
              });
            document
              .getElementById("toggle-shader")
              .addEventListener("click", (e) => {
                shaderState.enabled = !shaderState.enabled;
                e.target.textContent = shaderState.enabled ? "ON" : "OFF";
                e.target.classList.toggle("active", shaderState.enabled);
                playClick(520);
                showToast(
                  shaderState.enabled
                    ? "Custom GLSL Shader aktif!"
                    : "Mode Vanilla shading.",
                );
              });
            document
              .getElementById("toggle-snow")
              .addEventListener("click", (e) => {
                playerState.showSnow = !playerState.showSnow;
                snowPoints.visible = playerState.showSnow;
                e.target.textContent = playerState.showSnow ? "ON" : "OFF";
                e.target.classList.toggle("active", playerState.showSnow);
              });
            document
              .getElementById("modal-reset-char")
              .addEventListener("click", () => {
                playerState.targetRotationY = -0.32;
                showToast("Sudut karakter direset.");
              });
          });

        document.getElementById("btn-inbox").addEventListener("click", () => {
          document.getElementById("inbox-dot").style.display = "none";
          playClick(440);
          showToast("Inbox — Fitur segera hadir");
        });

        document.getElementById("btn-social").addEventListener("click", () => {
          playClick(440);
          showToast("Social — Fitur segera hadir");
        });

        // Keyboard shortcuts: Escape closes overlays / resets category focus
        window.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            if (modalBackdrop.classList.contains("open")) closeModal();
            else if (dressingDrawer.classList.contains("open"))
              closeDressingRoom();
            else if (camState.lockedId) {
              camState.lockedId = null;
              camState.hoveredId = null;
              syncPathUI("portrait");
              showToast("Kamera kembali ke karakter.");
            }
          }
        });

        // ============================================================
        // 9. ANIMATION LOOP (starts strictly after window.onload)
        // ============================================================
        const clock = new THREE.Clock();
        const tagWorldPos = new THREE.Vector3();
        let vaultLidAngle = 0;
        let sceneAnimTime = 0;

        function animate() {
          requestAnimationFrame(animate);
          if (document.hidden) {
            clock.getDelta();
            return;
          }
          const rawDt = Math.min(clock.getDelta(), 0.05);
          const modalOpen = modalBackdrop.classList.contains("open");
          if (modalOpen) {
            if (charShaderUniforms) {
              charShaderUniforms.uShaderStrength.value +=
                ((shaderState.enabled ? 1.0 : 0.0) -
                  charShaderUniforms.uShaderStrength.value) *
                Math.min(1, rawDt * 8);
              charShaderUniforms.uRimIntensity.value =
                shaderState.rimIntensity;
            }
            if (playerState.animation === "spin") {
              playerState.targetRotationY += rawDt * 1.1;
            }
            playerState.rotationY +=
              (playerState.targetRotationY - playerState.rotationY) * 0.12;
            playerRoot.rotation.y = playerState.rotationY;
            renderer.render(scene, camera);
            return;
          }
          const dt = rawDt;
          sceneAnimTime += dt;
          const t = sceneAnimTime;

          // Smooth scroll progression (0 = Hero Camp view, 1 = Choose Your Path close-up)
          const rawScroll = getRawScrollProgress();
          const rawChanged = Math.abs(rawScroll - prevRawScroll) > 0.0004;
          prevRawScroll = rawScroll;
          if (rawChanged) {
            lastRawScrollChangeMs = performance.now();
          }
          smoothScroll += (rawScroll - smoothScroll) * Math.min(1, dt * 6.5);
          const sp = smoothScroll;
          const isScrollingNow =
            performance.now() - lastRawScrollChangeMs < 200 && sp > 0.01;

          const drOpen = dressingDrawer.classList.contains("open");
          pathAlphaCurrent = THREE.MathUtils.clamp((sp - 0.68) / 0.28, 0, 1);
          pathUiInteractive = pathAlphaCurrent > 0.45 && !drOpen;

          // Reset locked/hovered category automatically when scrolling back up or when UI becomes inactive
          if (sp < 0.45 && (camState.lockedId || camState.hoveredId)) {
            camState.lockedId = null;
            camState.hoveredId = null;
          } else if (!pathUiInteractive && camState.hoveredId) {
            camState.hoveredId = null;
          }

          // Determine active close-up camera preset & synchronize HUD from single source of truth
          const activeCamId = getActiveCamId(sp);
          syncPathUI(activeCamId);

          pathHeadingMain.classList.toggle("fx-neon", sp > 0.01);
          pathHeadingMain.classList.toggle("fx-scrolling", isScrollingNow);
          pathHeadingMain.classList.toggle(
            "fx-portrait",
            activeCamId === "portrait" && sp >= 0.5,
          );
          if (
            isScrollingNow &&
            pathAlphaCurrent > 0.1 &&
            t - lastScrollScramble > 0.25
          ) {
            lastScrollScramble = t;
            const preset =
              CAMERA_PRESETS[activeCamId] || CAMERA_PRESETS.portrait;
            scrambleHeadingLines(preset, 420);
          }

          // Update custom GLSL shader uniforms smoothly
          if (charShaderUniforms) {
            charShaderUniforms.uTime.value = t;
            const targetStrength = shaderState.enabled ? 1.0 : 0.0;
            charShaderUniforms.uShaderStrength.value +=
              (targetStrength - charShaderUniforms.uShaderStrength.value) *
              Math.min(1, dt * 8);
            charShaderUniforms.uRimIntensity.value = shaderState.rimIntensity;
          }
          if (sunHaloUniforms) {
            sunHaloUniforms.uTime.value = t;
          }

          // Smooth pointer lerp for gentle parallax
          smoothPointer.x += (pointerNDC.x - smoothPointer.x) * 0.06;
          smoothPointer.y += (pointerNDC.y - smoothPointer.y) * 0.06;

          const activePreset =
            CAMERA_PRESETS[activeCamId] || CAMERA_PRESETS.portrait;
          camState.desiredPos.copy(activePreset.pos);
          camState.desiredPos.x += smoothPointer.x * activePreset.parallaxPos;
          camState.desiredPos.y +=
            smoothPointer.y * (activePreset.parallaxPos * 0.55);

          camState.desiredTarget.copy(activePreset.target);
          camState.desiredTarget.x +=
            smoothPointer.x * activePreset.parallaxLook;
          camState.desiredTarget.y +=
            smoothPointer.y * (activePreset.parallaxLook * 0.55);

          const camLerp = 1 - Math.exp(-4.6 * dt);
          camState.currentPos.lerp(camState.desiredPos, camLerp);
          camState.currentTarget.lerp(camState.desiredTarget, camLerp);

          camera.position.copy(camState.currentPos);
          camera.lookAt(camState.currentTarget);

          // Animate Campfire sprite strip (8 frames stacked vertically), light flicker, embers & smoke
          const fireFrame = Math.floor(t * 10) % 8;
          campfireFireTex.offset.y = 1 - (fireFrame + 1) / 8;
          campfireLight.intensity =
            7.4 + Math.sin(t * 11) * 0.95 + Math.cos(t * 17.5) * 0.55;
          flames.forEach((f) => {
            f.scale.y = 0.94 + Math.sin(t * 9 + f.userData.phase) * 0.1;
          });
          smokePuffs.forEach((s) => {
            s.position.y += s.userData.speed * dt;
            s.position.x = Math.sin(t * 0.9 + s.userData.phase) * 0.18;
            if (s.position.y > 4.2) s.position.y = 0.95;
            const norm = 1 - (s.position.y - 0.95) / 3.25;
            s.scale.setScalar(0.8 + (1 - norm) * 1.15);
          });
          embers.forEach((em) => {
            em.position.y += em.userData.speed * dt;
            const swirl = em.userData.ang + t * 1.4;
            em.position.x = Math.cos(swirl) * em.userData.radius;
            em.position.z = Math.sin(swirl) * em.userData.radius;
            if (em.position.y > 2.25) {
              em.position.y = 0.45 + Math.random() * 0.2;
            }
          });
          lanternLight.intensity = 1.8 + Math.sin(t * 4.5) * 0.22;
          tentLight.intensity =
            1.7 + Math.sin(t * 3.8) * 0.18 + Math.cos(t * 7.2) * 0.08;
          // Gently bob & spin the miniature golden key icon above the crate inside tent doorway
          keyIconGroup.position.y = 0.72 + Math.sin(t * 2.4) * 0.05;
          keyIconGroup.rotation.y = t * 1.4;

          // Animate Player Vault chest lid opening smoothly when focused on Vaults
          const targetLidAngle = activeCamId === "vaults" ? -0.98 : 0.0;
          vaultLidAngle +=
            (targetLidAngle - vaultLidAngle) * (1 - Math.exp(-5.0 * dt));
          vaultLidPivot.rotation.x = vaultLidAngle;
          const lidOpenNorm = Math.min(1, Math.abs(vaultLidAngle) / 0.98);
          vaultLight.intensity = 0;
          vaultCoreMat.opacity = 0.25 + lidOpenNorm * 0.65;

          // Drift clouds gently across the night sky
          cloudGroup.children.forEach((c, idx) => {
            c.position.x += (0.18 + (idx % 3) * 0.05) * dt;
            if (c.position.x > 80) c.position.x = -80;
          });

          // Gently bob glowing fireflies through the forest camp
          if (playerState.showSnow) {
            const posArr = snowGeo.attributes.position.array;
            for (let i = 0; i < snowCount; i++) {
              const sd = fireflySeeds[i];
              posArr[i * 3] = sd.bx + Math.sin(t * sd.speed + sd.phase) * 0.45;
              posArr[i * 3 + 1] =
                sd.by + Math.cos(t * sd.speed * 0.8 + sd.phase) * 0.3;
              posArr[i * 3 + 2] =
                sd.bz + Math.sin(t * sd.speed * 0.6 + sd.phase * 1.3) * 0.35;
            }
            snowGeo.attributes.position.needsUpdate = true;
            snowMat.opacity = 0.62 + 0.32 * Math.sin(t * 2.4);
          }

          // Smoothly fade Hero Menu, Wakanda SMP title, Scroll Cue & Path UI during scroll
          const menuAlpha = drOpen ? 0 : 1 - THREE.MathUtils.clamp(sp / 0.25, 0, 1);
          menuColumn.style.opacity = menuAlpha;
          menuColumn.style.pointerEvents =
            !drOpen && menuAlpha > 0.2 ? "auto" : "none";
          const wakandaTitleEl = document.getElementById("wakanda-title");
          wakandaTitleEl.style.opacity = menuAlpha;
          wakandaTitleEl.style.pointerEvents =
            !drOpen && menuAlpha > 0.2 ? "auto" : "none";

          const scrollCueEl = document.getElementById("btn-scroll-cue");
          scrollCueEl.style.opacity = drOpen
            ? 0
            : Math.max(0, 1 - sp * 4.5);
          scrollCueEl.style.pointerEvents =
            !drOpen && sp < 0.1 ? "auto" : "none";

          pathUiEl.style.opacity = pathAlphaCurrent;
          pathUiEl.classList.toggle("active", pathUiInteractive);

          // Choreographed 3D Character Scroll Path (Hero side -> leaping 360 spin -> close-up portrait)
          const moveT = THREE.MathUtils.smoothstep(sp, 0.0, 1.0);
          const heroX = playerBasePos.x;
          const heroZ = playerBasePos.z;
          const portX = window.innerWidth < 720 ? 0.0 : 0.04;
          const portZ = window.innerWidth < 720 ? 2.75 : 3.05;
          const leapArc = Math.sin(moveT * Math.PI) * 0.52;
          const scrollSpinAngle = moveT * Math.PI * 2;
          const portY = -0.34;

          playerRoot.position.x = THREE.MathUtils.lerp(heroX, portX, moveT);
          playerRoot.position.z = THREE.MathUtils.lerp(heroZ, portZ, moveT);
          playerRoot.position.y =
            THREE.MathUtils.lerp(0.0, portY, moveT) + leapArc;

          pedestalGroup.position.x = playerRoot.position.x;
          pedestalGroup.position.z = playerRoot.position.z;
          const shadowScale = THREE.MathUtils.clamp(
            1 - leapArc * 0.45,
            0.65,
            1.0,
          );
          contactShadow.scale.setScalar(shadowScale);
          contactShadow.material.opacity = THREE.MathUtils.clamp(
            (1 - moveT) * (1 - leapArc * 0.7),
            0,
            1,
          );

          // Character rotation (hero yaw smoothly aligns to camera + dramatic scroll 360 spin)
          if (playerState.animation === "spin" && !isDragging) {
            playerState.targetRotationY += dt * 1.1;
          }
          playerState.rotationY +=
            (playerState.targetRotationY - playerState.rotationY) * 0.12;
          const baseYaw = THREE.MathUtils.lerp(
            playerState.rotationY,
            0.0,
            moveT,
          );
          playerRoot.rotation.y = baseYaw + scrollSpinAngle;

          // Character limb animations + airborne leap tuck when jumping into portrait
          const {
            headPivot,
            rightArmPivot,
            leftArmPivot,
            rightLegPivot,
            leftLegPivot,
          } = parts;
          if (headPivot) {
            const leapSwing = Math.sin(moveT * Math.PI);
            const headDamp = 1 - Math.exp(-7.5 * dt);

            if (
              playerState.animation === "idle" ||
              playerState.animation === "spin"
            ) {
              const breathe = Math.sin(t * 2.2) * 0.04;
              const isClosePortrait =
                activeCamId === "portrait" && sp > 0.85;
              const targetLook = computePreciseHeadAngles(
                isClosePortrait ? 0.62 : 0.58,
                isClosePortrait ? 0.30 : 0.28,
              );
              headPivot.rotation.y +=
                (targetLook.yaw * (1 - leapSwing) - headPivot.rotation.y) *
                headDamp;
              headPivot.rotation.x +=
                (targetLook.pitch * (1 - leapSwing) - headPivot.rotation.x) *
                headDamp;
              rightArmPivot.rotation.x =
                Math.sin(t * 2.0) * 0.05 - leapSwing * 0.85;
              leftArmPivot.rotation.x =
                -Math.sin(t * 2.0) * 0.05 + leapSwing * 0.65;
              rightArmPivot.rotation.z = 0.04 + breathe + leapSwing * 0.22;
              leftArmPivot.rotation.z = -0.04 - breathe - leapSwing * 0.22;
              rightLegPivot.rotation.x = leapSwing * 0.45;
              leftLegPivot.rotation.x = -leapSwing * 0.35;
            } else if (playerState.animation === "walk") {
              const w = Math.sin(t * 6.5);
              headPivot.rotation.y += (0 - headPivot.rotation.y) * headDamp;
              headPivot.rotation.x +=
                (Math.sin(t * 13) * 0.03 - headPivot.rotation.x) * headDamp;
              rightArmPivot.rotation.x = w * 0.72;
              leftArmPivot.rotation.x = -w * 0.72;
              rightLegPivot.rotation.x = -w * 0.75;
              leftLegPivot.rotation.x = w * 0.75;
              rightArmPivot.rotation.z = 0.04;
              leftArmPivot.rotation.z = -0.04;
            } else if (playerState.animation === "wave") {
              const waveLook = computePreciseHeadAngles(0.55, 0.26);
              headPivot.rotation.y +=
                (waveLook.yaw - headPivot.rotation.y) * headDamp;
              headPivot.rotation.x +=
                (waveLook.pitch - headPivot.rotation.x) * headDamp;
              leftArmPivot.rotation.x = -2.45;
              leftArmPivot.rotation.z = -0.35 - Math.sin(t * 10) * 0.28;
              rightArmPivot.rotation.x = Math.sin(t * 2.0) * 0.04;
              rightArmPivot.rotation.z = 0.06;
              rightLegPivot.rotation.x = 0;
              leftLegPivot.rotation.x = 0;
            } else if (playerState.animation === "pose") {
              headPivot.rotation.y += (-0.12 - headPivot.rotation.y) * headDamp;
              headPivot.rotation.x += (-0.06 - headPivot.rotation.x) * headDamp;
              rightArmPivot.rotation.x = -0.45;
              rightArmPivot.rotation.z = 0.28;
              leftArmPivot.rotation.x = -0.95;
              leftArmPivot.rotation.z = -0.22;
              rightLegPivot.rotation.x = -0.18;
              leftLegPivot.rotation.x = 0.22;
            }
          }

          renderer.render(scene, camera);

          // Project floating nametag above character head & fade out smoothly during close-up
          tagWorldPos.set(
            playerRoot.position.x,
            playerRoot.position.y + 34.8 * playerScale,
            playerRoot.position.z,
          );
          tagWorldPos.project(camera);
          const nx = (tagWorldPos.x * 0.5 + 0.5) * window.innerWidth;
          const ny = (-tagWorldPos.y * 0.5 + 0.5) * window.innerHeight;
          nametagEl.style.left = `${nx}px`;
          nametagEl.style.top = `${ny}px`;
          const hideTagForCloseUp =
            tagWorldPos.z >= 1 ||
            drOpen ||
            sp > 0.38 ||
            activeCamId !== "portrait";
          nametagEl.style.opacity = hideTagForCloseUp ? "0" : "1";
        }

        // Start animation loop strictly after window onload event
        function startAnimation() {
          animate();
        }
        if (document.readyState === "complete") {
          startAnimation();
        } else {
          window.addEventListener("load", startAnimation);
        }
      })();
    

      (function () {
        const screen = document.getElementById("loading-screen");
        const fill = document.getElementById("loading-bar-fill");
        const pct = document.getElementById("loading-pct");
        const status = document.getElementById("loading-status");
        if (!screen || !fill || !pct || !status) return;

        const minDuration = 2400;
        const startTime = performance.now();
        let pageLoaded = document.readyState === "complete";
        if (!pageLoaded) {
          window.addEventListener("load", () => { pageLoaded = true; }, { once: true });
        }

        function tick(now) {
          const elapsed = now - startTime;
          const timeProgress = Math.min(1, elapsed / minDuration);
          const eased = 1 - Math.pow(1 - timeProgress, 2.2);
          const displayTarget = pageLoaded ? eased : Math.min(eased, 0.92);
          const percent = Math.round(displayTarget * 100);

          fill.style.width = percent + "%";
          pct.textContent = percent + "%";

          if (pageLoaded && timeProgress >= 1) {
            status.textContent = "READY";
            setTimeout(() => {
              screen.classList.add("is-done");
              setTimeout(() => {
                if (screen.parentNode) screen.parentNode.removeChild(screen);
              }, 1050);
            }, 180);
            return;
          }
          requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
      })();
    
