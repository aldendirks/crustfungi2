document.addEventListener("DOMContentLoaded", () => {
    const footer = document.querySelector("footer");
    const canvas = footer.querySelector(".footer-growth");
    const sporeButton = footer.querySelector(".footer-spore");
    const context = canvas.getContext("2d");
    if (!context) {
        console.error("Could not initialize footer growth canvas.");
        return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 768px), (pointer: coarse)");
    const tips = [];
    let width = 0;
    let height = 0;
    let frame = null;
    let lastTime = null;

    function resizeCanvas() {
        if (mobile.matches) return;
        const rect = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        const pixelWidth = Math.round(rect.width * ratio);
        const pixelHeight = Math.round(rect.height * ratio);
        if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;

        const previous = document.createElement("canvas");
        previous.width = canvas.width;
        previous.height = canvas.height;
        if (canvas.width && canvas.height) {
            previous.getContext("2d").drawImage(canvas, 0, 0);
        }
        const oldWidth = width;
        const oldHeight = height;
        width = rect.width;
        height = rect.height;
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (oldWidth && oldHeight) {
            context.drawImage(previous, 0, 0, oldWidth, oldHeight);
        }
        context.strokeStyle = "#665f40";
        context.fillStyle = "#665f40";
        context.lineCap = "round";
    }

    function makeTip(x, y, angle, colony) {
        return {
            x, y, angle, direction: angle, colony,
            branchIn: 20 + Math.random() * 30,
            thickness: 0.6 + Math.random() * 0.6,
        };
    }

    function grow(distance) {
        for (let i = tips.length - 1; i >= 0; i--) {
            const tip = tips[i];
            if (tip.x < 0 || tip.x > width || tip.y < 0 || tip.y > height) {
                tip.colony.count--;
                tips.splice(i, 1);
                continue;
            }

            const step = Math.min(distance, 3);
            tip.direction += (Math.random() - 0.5) * 0.15;
            tip.direction = Math.max(tip.angle - 0.45, Math.min(tip.angle + 0.45, tip.direction));
            const x = tip.x + Math.cos(tip.direction) * step;
            const y = tip.y + Math.sin(tip.direction) * step;

            context.beginPath();
            context.moveTo(tip.x, tip.y);
            context.lineTo(x, y);
            context.lineWidth = tip.thickness;
            context.stroke();
            tip.x = x;
            tip.y = y;
            tip.branchIn -= step;

            if (tip.branchIn <= 0 && tip.colony.count < 32 &&
                x > 0 && x < width && y > 0 && y < height) {
                // Keep new branches moving outward so each colony eventually reaches the edge.
                const outward = Math.atan2(y - tip.colony.y, x - tip.colony.x);
                const branch = tip.direction + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
                const offset = Math.atan2(Math.sin(branch - outward), Math.cos(branch - outward));
                const angle = outward + Math.max(-0.9, Math.min(0.9, offset));
                tips.push(makeTip(x, y, angle, tip.colony));
                tip.colony.count++;
                tip.branchIn = 25 + Math.random() * 40;
            }
        }
    }

    function animate(time) {
        if (lastTime !== null) {
            grow(Math.min((time - lastTime) * 0.045, 3));
        }
        lastTime = time;
        if (tips.length) {
            frame = requestAnimationFrame(animate);
        } else {
            frame = null;
            lastTime = null;
        }
    }

    function finishGrowth() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        lastTime = null;
        while (tips.length) grow(3);
    }

    function plant(x, y) {
        resizeCanvas();
        context.beginPath();
        context.ellipse(x, y, 3.5, 2, Math.random() * Math.PI, 0, Math.PI * 2);
        context.fill();
        const colony = { x, y, count: 2 + Math.floor(Math.random() * 7) };
        const start = Math.random() * Math.PI * 2;
        for (let i = 0; i < colony.count; i++) {
            tips.push(makeTip(x, y, start + i * Math.PI * 2 / colony.count + (Math.random() - 0.5) * 0.35, colony));
        }
        if (reducedMotion.matches) {
            finishGrowth();
        } else if (frame === null) {
            frame = requestAnimationFrame(animate);
        }
    }

    footer.addEventListener("click", event => {
        if (mobile.matches) return;
        if (event.target.closest("a, button, input, select, textarea")) return;
        const rect = canvas.getBoundingClientRect();
        plant(event.clientX - rect.left, event.clientY - rect.top);
    });

    sporeButton.addEventListener("click", () => {
        if (mobile.matches) return;
        const rect = canvas.getBoundingClientRect();
        const button = sporeButton.getBoundingClientRect();
        plant(button.left + button.width / 2 - rect.left, button.top + button.height / 2 - rect.top);
    });

    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) finishGrowth();
    });
    const resizeObserver = new ResizeObserver(resizeCanvas);
    function updateAvailability() {
        if (mobile.matches) {
            resizeObserver.disconnect();
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            lastTime = null;
            tips.length = 0;
            width = 0;
            height = 0;
            canvas.width = 0;
            canvas.height = 0;
        } else {
            resizeCanvas();
            resizeObserver.observe(footer);
        }
    }
    mobile.addEventListener("change", updateAvailability);
    updateAvailability();
});
