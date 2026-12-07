"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  length: number;
  speed: number;
  vx: number;
  vy: number;
  opacity: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
}

export const BackgroundEffect: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    // Retina & High-DPI support
    const setupCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupCanvas();

    // Mouse coordinates & interaction radius
    const mouse = {
      x: -2000,
      y: -2000,
      radius: 170,
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = -2000;
      mouse.y = -2000;
    };

    // Interactive Starburst & Shockwave on pointerdown
    const shockwaves: Shockwave[] = [];
    const sparks: Spark[] = [];
    const sparkPalette = [
      "220, 235, 255", // Silver Blue
      "255, 255, 255", // Pure Diamond White
      "168, 85, 247",  // Electric Purple
      "56, 189, 248",  // Neon Cyan
      "244, 114, 182", // Vivid Pink
    ];

    const handlePointerDown = (e: PointerEvent) => {
      // 1. Shockwave Ring
      if (shockwaves.length < 8) {
        shockwaves.push({
          x: e.clientX,
          y: e.clientY,
          radius: 6,
          maxRadius: Math.random() * 40 + 90,
          alpha: 0.75,
          speed: 4.8,
        });
      }

      // 2. Exploding Spark Particles
      const sparkCount = width < 768 ? 14 : 22;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.4;
        const speed = Math.random() * 5.5 + 2.5;
        const color = sparkPalette[Math.floor(Math.random() * sparkPalette.length)];
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 2 + 1,
          alpha: 1,
          decay: Math.random() * 0.02 + 0.018,
          color,
        });
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    // Particle Setup: 85 on desktop, 42 on mobile for optimal density & 60fps
    let particles: Particle[] = [];

    const initParticles = () => {
      const count = width < 768 ? 42 : 85;
      particles = [];
      for (let i = 0; i < count; i++) {
        const baseAlpha = Math.random() * 0.45 + 0.35; // 0.35 - 0.80 bright silver
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.55,
          vy: (Math.random() - 0.5) * 0.55,
          radius: Math.random() * 1.6 + 1.2,
          baseAlpha,
          alpha: baseAlpha,
          twinkleSpeed: Math.random() * 0.03 + 0.015,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    initParticles();

    const handleResize = () => {
      setupCanvas();
      initParticles();
    };

    window.addEventListener("resize", handleResize);

    // Shooting Stars (Kayan Yıldızlar)
    const shootingStars: ShootingStar[] = [];

    const createShootingStar = () => {
      if (shootingStars.length >= 2) return;
      const startX = Math.random() * width;
      const startY = Math.random() * (height * 0.45);
      const angle = Math.PI / 4 + (Math.random() - 0.5) * 0.25; // ~45 deg diagonal
      const speed = Math.random() * 6 + 9;

      shootingStars.push({
        x: startX,
        y: startY,
        length: Math.random() * 90 + 70,
        speed,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        opacity: 0.9,
      });
    };

    // Trigger shooting stars every 4.5 seconds
    const starInterval = setInterval(() => {
      if (Math.random() > 0.3) {
        createShootingStar();
      }
    }, 4500);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Mouse Ambient Glow
      if (mouse.x > 0 && mouse.y > 0) {
        const glow = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius * 1.6
        );
        glow.addColorStop(0, "rgba(220, 230, 255, 0.08)");
        glow.addColorStop(0.5, "rgba(180, 200, 240, 0.03)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Particles & Constellation Lines
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Twinkle
        p.phase += p.twinkleSpeed;
        const twinkle = Math.sin(p.phase) * 0.2;

        // Position update
        p.x += p.vx;
        p.y += p.vy;

        // Wrap edges
        if (p.x < -15) p.x = width + 15;
        if (p.x > width + 15) p.x = -15;
        if (p.y < -15) p.y = height + 15;
        if (p.y > height + 15) p.y = -15;

        // Mouse interaction
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouse.radius && mouse.x > 0) {
          const force = (mouse.radius - dist) / mouse.radius;
          p.x -= (dx / dist) * force * 2.2;
          p.y -= (dy / dist) * force * 2.2;
          p.alpha = Math.min(1, p.baseAlpha + 0.4);

          // Interactive constellation line directly to mouse cursor!
          const mouseLineAlpha = (1 - dist / mouse.radius) * 0.45;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = `rgba(225, 235, 255, ${mouseLineAlpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          p.alpha = Math.max(0.2, Math.min(0.9, p.baseAlpha + twinkle));
        }

        // Draw particle dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 245, 255, ${p.alpha})`;
        ctx.fill();

        // Connect nearby particles
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const distBetween = Math.hypot(p.x - p2.x, p.y - p2.y);
          const maxDist = 135;

          if (distBetween < maxDist) {
            const lineAlpha = (1 - distBetween / maxDist) * 0.26;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(215, 225, 250, ${lineAlpha})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      // 3. Shooting Stars
      for (let s = shootingStars.length - 1; s >= 0; s--) {
        const star = shootingStars[s];
        star.x += star.vx;
        star.y += star.vy;
        star.opacity -= 0.016;

        if (star.opacity <= 0 || star.x > width + 100 || star.y > height + 100) {
          shootingStars.splice(s, 1);
          continue;
        }

        const tailX = star.x - (star.vx / star.speed) * star.length;
        const tailY = star.y - (star.vy / star.speed) * star.length;

        const starGrad = ctx.createLinearGradient(star.x, star.y, tailX, tailY);
        starGrad.addColorStop(0, `rgba(255, 255, 255, ${star.opacity})`);
        starGrad.addColorStop(0.3, `rgba(220, 235, 255, ${star.opacity * 0.7})`);
        starGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = starGrad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(star.x, star.y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx.fill();
      }

      // 4. Interactive Shockwaves
      for (let w = shockwaves.length - 1; w >= 0; w--) {
        const sw = shockwaves[w];
        sw.radius += sw.speed;
        sw.alpha = Math.max(0, 0.75 * (1 - sw.radius / sw.maxRadius));

        if (sw.radius >= sw.maxRadius || sw.alpha <= 0.01) {
          shockwaves.splice(w, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200, 220, 255, ${sw.alpha})`;
        ctx.lineWidth = Math.max(0.7, (1 - sw.radius / sw.maxRadius) * 2.2);
        ctx.stroke();
      }

      // 5. Interactive Starburst Sparks
      for (let p = sparks.length - 1; p >= 0; p--) {
        const sp = sparks[p];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.95;
        sp.vy = sp.vy * 0.95 + 0.07; // Gravity
        sp.alpha -= sp.decay;

        if (sp.alpha <= 0) {
          sparks.splice(p, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius * sp.alpha, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${sp.color}, ${sp.alpha})`;
        ctx.shadowColor = `rgba(${sp.color}, 0.8)`;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0; // Reset shadow for next draws
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearInterval(starInterval);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.58 }}
    />
  );
};
