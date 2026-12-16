document.addEventListener("DOMContentLoaded", () => {
  const particleHeading = document.querySelector(".particle-heading");
  const particleCanvas = particleHeading?.querySelector(".particle-heading__canvas");
  const particleText = particleHeading?.querySelector(".particle-heading__text");

  if (particleHeading && particleCanvas && particleText) {
    const context = particleCanvas.getContext("2d");
    const sampleCanvas = document.createElement("canvas");
    const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });

    if (context && sampleContext) {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const particles = [];
      const debris = [];
      const pointer = { x: 0, y: 0, active: false };
      let frame = 0;
      let previousTime = 0;
      let disposed = false;
      let settled = false;
      let glitchTick = 0;
      const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

      const draw = (elapsed = 16) => {
        const ratio = pixelRatio();
        const bounds = particleCanvas.getBoundingClientRect();
        const width = bounds.width;
        const height = bounds.height;
        if (!width || !height) return;

        if (
          particleCanvas.width !== Math.round(width * ratio) ||
          particleCanvas.height !== Math.round(height * ratio)
        ) {
          particleCanvas.width = Math.round(width * ratio);
          particleCanvas.height = Math.round(height * ratio);
        }

        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        const step = Math.min(Math.max(elapsed / 16.67, 0.5), 2);
        const radius = Math.max(54, Math.min(104, width * 0.14));
        let isMoving = false;

        particles.forEach((particle) => {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const influence =
            pointer.active && distance < radius ? 1 - distance / radius : 0;

          if (influence > 0) {
            const safeDistance = Math.max(distance, 0.001);
            const force = influence * 1.15 * step;
            particle.vx += (dx / safeDistance) * force;
            particle.vy += (dy / safeDistance) * force;
          }

          particle.vx += (particle.targetX - particle.x) * 0.075 * step;
          particle.vy += (particle.targetY - particle.y) * 0.075 * step;
          const friction = Math.pow(pointer.active ? 0.88 : 0.79, step);
          particle.vx *= friction;
          particle.vy *= friction;
          particle.x += particle.vx * step;
          particle.y += particle.vy * step;

          if (
            Math.abs(particle.targetX - particle.x) > 0.3 ||
            Math.abs(particle.targetY - particle.y) > 0.3 ||
            Math.abs(particle.vx) > 0.08 ||
            Math.abs(particle.vy) > 0.08
          ) {
            isMoving = true;
          }

          const cyan = influence > 0.08;
          context.fillStyle = cyan
            ? `rgba(92, 238, 231, ${0.72 + influence * 0.28})`
            : "rgba(248, 249, 246, 0.94)";
          context.fillRect(
            particle.x,
            particle.y,
            particle.size,
            particle.size
          );
        });

        if (pointer.active && particles.length) {
          const source = particles[(glitchTick * 17) % particles.length];
          if (Math.random() < 0.12 && debris.length < 18) {
            debris.push({
              x: source.x,
              y: source.y,
              vx: (Math.random() - 0.5) * 2.8,
              vy: (Math.random() - 0.5) * 2.8,
              life: 1,
              size: 1 + Math.random() * 1.2,
            });
          }

          if (glitchTick % 5 === 0) {
            context.fillStyle = "rgba(75, 226, 225, 0.38)";
            context.fillRect(
              pointer.x - 12 + Math.random() * 24,
              pointer.y - 7 + Math.random() * 14,
              4 + Math.random() * 14,
              1
            );
          }
          glitchTick += 1;
        }

        for (let index = debris.length - 1; index >= 0; index -= 1) {
          const spark = debris[index];
          spark.x += spark.vx * step;
          spark.y += spark.vy * step;
          spark.vx *= 0.97;
          spark.vy *= 0.97;
          spark.life -= 0.025 * step;
          context.fillStyle = `rgba(93, 235, 230, ${Math.max(spark.life, 0)})`;
          context.fillRect(spark.x, spark.y, spark.size, spark.size);
          if (spark.life <= 0) debris.splice(index, 1);
        }

        settled = !isMoving && debris.length === 0;
        if (!settled || pointer.active) {
          frame = window.requestAnimationFrame(animate);
        }
      };

      const animate = (time) => {
        if (disposed) return;
        const elapsed = previousTime ? Math.min(time - previousTime, 32) : 16;
        previousTime = time;
        frame = 0;
        draw(elapsed);
      };

      const rebuildParticles = () => {
        if (disposed) return;
        const bounds = particleCanvas.getBoundingClientRect();
        const width = bounds.width;
        const height = bounds.height;
        if (!width || !height) return;

        const ratio = pixelRatio();
        particleCanvas.width = Math.round(width * ratio);
        particleCanvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);

        const style = window.getComputedStyle(particleHeading);
        const fontSize = parseFloat(style.fontSize) || 32;
        const fontFamily = style.fontFamily || "sans-serif";
        sampleCanvas.width = Math.ceil(width);
        sampleCanvas.height = Math.ceil(height);
        sampleContext.clearRect(0, 0, width, height);
        sampleContext.font = `${style.fontWeight} ${fontSize}px ${fontFamily}`;
        sampleContext.textAlign = style.textAlign === "center" ? "center" : "left";
        sampleContext.textBaseline = "middle";
        const textWidth = sampleContext.measureText(particleText.textContent.trim()).width;
        const textX =
          sampleContext.textAlign === "center"
            ? width / 2
            : Math.max(0, (width - textWidth) / 2);
        sampleContext.fillStyle = "#fff";
        sampleContext.fillText(
          particleText.textContent.trim(),
          textX,
          height / 2,
          width
        );

        const image = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
        const gap = Math.max(1, Math.round(fontSize / 32));
        const nextParticles = [];
        for (let y = 0; y < sampleCanvas.height; y += gap) {
          for (let x = 0; x < sampleCanvas.width; x += gap) {
            if (image.data[(y * sampleCanvas.width + x) * 4 + 3] < 120) continue;

            const offsetX = reducedMotion ? 0 : (Math.random() - 0.5) * 96;
            const offsetY = reducedMotion ? 0 : (Math.random() - 0.5) * 72;
            nextParticles.push({
              x: x + offsetX,
              y: y + offsetY,
              targetX: x,
              targetY: y,
              vx: 0,
              vy: 0,
              size: Math.max(0.75, gap * 0.52),
            });
          }
        }

        if (!nextParticles.length) return;
        particles.splice(0, particles.length, ...nextParticles);
        debris.length = 0;
        particleHeading.classList.add("particle-ready");
        settled = false;

        if (reducedMotion) {
          draw();
        } else if (!frame) {
          previousTime = 0;
          frame = window.requestAnimationFrame(animate);
        }
      };

      const updatePointer = (event) => {
        if (event.pointerType === "touch" && event.type === "pointermove") return;
        const bounds = particleCanvas.getBoundingClientRect();
        pointer.x = event.clientX - bounds.left;
        pointer.y = event.clientY - bounds.top;
        pointer.active = true;
        if (!frame && !reducedMotion) {
          previousTime = 0;
          frame = window.requestAnimationFrame(animate);
        }
      };
      const releasePointer = () => {
        pointer.active = false;
        if (!frame && !reducedMotion && !settled) {
          previousTime = 0;
          frame = window.requestAnimationFrame(animate);
        }
      };

      if (!reducedMotion) {
        particleText.addEventListener("pointerenter", updatePointer);
        particleText.addEventListener("pointermove", updatePointer);
        particleText.addEventListener("pointerleave", releasePointer);
        particleText.addEventListener("pointerdown", updatePointer);
        particleText.addEventListener("pointerup", releasePointer);
      }

      const resizeObserver =
        "ResizeObserver" in window
          ? new ResizeObserver(rebuildParticles)
          : null;
      resizeObserver?.observe(particleHeading);
      if (!resizeObserver) window.addEventListener("resize", rebuildParticles);

      rebuildParticles();
      document.fonts?.ready.then(rebuildParticles);
      window.addEventListener(
        "pagehide",
        () => {
          disposed = true;
          if (frame) window.cancelAnimationFrame(frame);
          resizeObserver?.disconnect();
          window.removeEventListener("resize", rebuildParticles);
          particleText.removeEventListener("pointerenter", updatePointer);
          particleText.removeEventListener("pointermove", updatePointer);
          particleText.removeEventListener("pointerleave", releasePointer);
          particleText.removeEventListener("pointerdown", updatePointer);
          particleText.removeEventListener("pointerup", releasePointer);
        },
        { once: true }
      );
    }
  }

  const cursorMedia = window.matchMedia(
    "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)"
  );

  if (cursorMedia.matches) {
    const cursorDot = document.createElement("div");
    const cursorRing = document.createElement("div");
    cursorDot.className = "custom-cursor-dot";
    cursorRing.className = "custom-cursor-ring";
    cursorRing.innerHTML = `
      <span class="custom-cursor-lightning" aria-hidden="true">
        <svg viewBox="0 0 24 32" focusable="false">
          <path d="M14.6 1.5 3.8 18h7l-1.4 12.5L20.2 12h-7.1l1.5-10.5Z"></path>
        </svg>
      </span>
      <span class="custom-cursor-arc" aria-hidden="true"></span>
      <span class="custom-cursor-sparks" aria-hidden="true">
        <i></i><i></i><i></i>
      </span>
    `;
    cursorDot.setAttribute("aria-hidden", "true");
    cursorRing.setAttribute("aria-hidden", "true");
    document.body.append(cursorRing, cursorDot);

    let pointerX = 0;
    let pointerY = 0;
    let ringX = 0;
    let ringY = 0;
    let lastFrameTime = 0;
    let animationFrame = 0;
    let hasPointerPosition = false;
    let electricalTimer = 0;
    let pulseTimer = 0;

    const clearElectricalEffects = () => {
      window.clearTimeout(electricalTimer);
      electricalTimer = 0;
      cursorRing.classList.remove(
        "is-flickering",
        "is-sparking",
        "is-arcing"
      );
    };

    const scheduleElectricalEffect = () => {
      if (electricalTimer || !hasPointerPosition) return;

      electricalTimer = window.setTimeout(() => {
        electricalTimer = 0;
        const effectRoll = Math.random();
        const effectClass =
          effectRoll < 0.48
            ? "is-flickering"
            : effectRoll < 0.78
              ? "is-sparking"
              : "is-arcing";
        const effectDuration =
          effectClass === "is-flickering" ? 180 : 260;

        cursorRing.classList.add(effectClass);
        electricalTimer = window.setTimeout(() => {
          cursorRing.classList.remove(effectClass);
          electricalTimer = 0;
          scheduleElectricalEffect();
        }, effectDuration);
      }, 1800 + Math.random() * 2800);
    };

    const pulseElectricalEnergy = () => {
      window.clearTimeout(pulseTimer);
      cursorRing.classList.add("is-electrical-pulse");
      pulseTimer = window.setTimeout(() => {
        cursorRing.classList.remove("is-electrical-pulse");
        pulseTimer = 0;
      }, 230);
    };

    const setInteractiveState = (target) => {
      const isInteractive =
        target instanceof Element &&
        target.closest(
          "a, button, [role='button'], input, select, textarea, summary, [data-cursor-hover]"
        );
      cursorRing.classList.toggle("is-hovering", Boolean(isInteractive));
    };

    const animateCursor = (time) => {
      const easing = 1 - Math.exp(-Math.min(time - lastFrameTime || 16, 32) / 70);
      lastFrameTime = time;
      ringX += (pointerX - ringX) * easing;
      ringY += (pointerY - ringY) * easing;

      cursorDot.style.setProperty("--cursor-x", `${pointerX}px`);
      cursorDot.style.setProperty("--cursor-y", `${pointerY}px`);
      cursorRing.style.setProperty("--cursor-x", `${ringX}px`);
      cursorRing.style.setProperty("--cursor-y", `${ringY}px`);

      if (Math.abs(pointerX - ringX) < 0.1 && Math.abs(pointerY - ringY) < 0.1) {
        ringX = pointerX;
        ringY = pointerY;
        cursorRing.style.setProperty("--cursor-x", `${ringX}px`);
        cursorRing.style.setProperty("--cursor-y", `${ringY}px`);
        animationFrame = 0;
        return;
      }

      animationFrame = window.requestAnimationFrame(animateCursor);
    };

    const showCursor = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;

      pointerX = event.clientX;
      pointerY = event.clientY;

      if (!hasPointerPosition) {
        ringX = pointerX;
        ringY = pointerY;
        hasPointerPosition = true;
      }

      cursorDot.classList.add("is-visible");
      cursorRing.classList.add("is-visible");
      setInteractiveState(event.target);
      scheduleElectricalEffect();

      if (!animationFrame) {
        lastFrameTime = 0;
        animationFrame = window.requestAnimationFrame(animateCursor);
      }
    };

    const hideCursor = () => {
      cursorDot.classList.remove("is-visible", "is-pressed");
      cursorRing.classList.remove("is-visible", "is-hovering", "is-pressed");
      clearElectricalEffects();
      window.clearTimeout(pulseTimer);
      pulseTimer = 0;
      cursorRing.classList.remove("is-electrical-pulse");
      hasPointerPosition = false;
    };

    document.addEventListener("pointermove", showCursor);
    document.addEventListener("pointerdown", (event) => {
      if (!event.pointerType || event.pointerType === "mouse") {
        cursorDot.classList.add("is-pressed");
        cursorRing.classList.add("is-pressed");
        pulseElectricalEnergy();
      }
    });
    document.addEventListener("pointerup", () => {
      cursorDot.classList.remove("is-pressed");
      cursorRing.classList.remove("is-pressed");
    });
    window.addEventListener("pointerleave", hideCursor);
    window.addEventListener("blur", hideCursor);
  }

  const contactForm = document.getElementById("contactForm");
  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const name = String(formData.get("name") ?? "");
    const email = String(formData.get("email") ?? "");
    const subject = String(formData.get("subject") ?? "");
    const message = String(formData.get("message") ?? "");
    const body = `Name: ${name}\r\nEmail: ${email}\r\n\r\n${message}`;
    const mailto = new URL("mailto:sadevpahasara49@gmail.com");

    mailto.searchParams.set("subject", subject);
    mailto.searchParams.set("body", body);
    window.location.href = mailto.toString();
  });

  const revealTargets = document.querySelectorAll(
    ".portfolio-header, .portfolio-card, .sec31, .services-header, .service-card, " +
      ".skills-heading, .skills-subtitle, .skill-subtitles, .skills-card, " +
      ".approach-heading, .approach-card, .contact-heading, .contact-info, " +
      ".contact-form-wrapper, .footer-brand, .footer-column, .footerimage"
  );

  revealTargets.forEach((element) => element.classList.add("reveal"));

  const revealElements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealElements.forEach((element) => observer.observe(element));
  }

  const footerBrand = document.querySelector(".footer-brand");
  const footerImageStack = footerBrand?.querySelector(".footer-brand-image-stack");
  const revealImage = footerImageStack?.querySelector(".footer-brand-image-reveal");
  const supportsImageMask =
    typeof CSS !== "undefined" &&
    (CSS.supports("mask-image", "radial-gradient(circle, #000, transparent)") ||
      CSS.supports("-webkit-mask-image", "radial-gradient(circle, #000, transparent)"));

  if (cursorMedia.matches && footerBrand && footerImageStack && revealImage && supportsImageMask) {
    let pointerX = 0;
    let pointerY = 0;
    let revealFrame = 0;

    const renderReveal = () => {
      revealImage.style.setProperty("--reveal-x", `${pointerX}px`);
      revealImage.style.setProperty("--reveal-y", `${pointerY}px`);
      revealImage.classList.add("is-active");
      revealFrame = 0;
    };

    footerBrand.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;

      const bounds = footerImageStack.getBoundingClientRect();
      pointerX = event.clientX - bounds.left;
      pointerY = event.clientY - bounds.top;

      if (!revealFrame) {
        revealFrame = window.requestAnimationFrame(renderReveal);
      }
    });

    footerBrand.addEventListener("pointerleave", () => {
      if (revealFrame) {
        window.cancelAnimationFrame(revealFrame);
        revealFrame = 0;
      }

      revealImage.classList.remove("is-active");
    });
  }

  const progressBars = document.querySelectorAll(".progress-bar");
  if (!("IntersectionObserver" in window)) {
    progressBars.forEach((bar) => bar.classList.add("is-visible"));
  } else {
    const progressObserver = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    progressBars.forEach((bar) => progressObserver.observe(bar));
  }

  const skillFilterNav = document.querySelector(".skill-filter-nav");
  const skillGrid = document.querySelector("#skill-card-grid");

  if (skillFilterNav && skillGrid) {
    const skillCards = Array.from(skillGrid.querySelectorAll(".skill-card"));
    const filterButtons = Array.from(
      skillFilterNav.querySelectorAll("[data-skill-filter]")
    );
    const gsap = window.gsap;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const canAnimate = Boolean(gsap && !prefersReducedMotion);
    let activeCategory = "all";
    let filterTween = null;
    let entranceObserver = null;

    const restartProgressBars = (cards) => {
      const bars = cards.flatMap((card) =>
        Array.from(card.querySelectorAll(".progress-bar"))
      );

      bars.forEach((bar) => bar.classList.remove("is-visible"));
      window.requestAnimationFrame(() => {
        bars.forEach((bar) => {
          if (!bar.closest(".skill-card")?.hidden) {
            bar.classList.add("is-visible");
          }
        });
      });
    };

    if (canAnimate) {
      skillCards.forEach((card) =>
        card.classList.add("is-filter-animating")
      );
      gsap.set(skillCards, { autoAlpha: 0, y: 14 });

      const revealInitialCards = () => {
        filterTween = gsap.to(skillCards, {
          autoAlpha: 1,
          y: 0,
          duration: 0.48,
          stagger: 0.045,
          ease: "power2.out",
          onComplete: () => {
            gsap.set(skillCards, {
              clearProps: "opacity,visibility,transform",
            });
            skillCards.forEach((card) =>
              card.classList.remove("is-filter-animating")
            );
            filterTween = null;
          },
        });
      };

      if ("IntersectionObserver" in window) {
        entranceObserver = new IntersectionObserver(
          (entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              observer.disconnect();
              entranceObserver = null;
              revealInitialCards();
            }
          },
          { threshold: 0.08 }
        );
        entranceObserver.observe(skillGrid);
      } else {
        revealInitialCards();
      }
    }

    const updateFilter = (category) => {
      if (category === activeCategory) return;
      activeCategory = category;

      filterButtons.forEach((button) => {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.skillFilter === category)
        );
      });

      if (entranceObserver) {
        entranceObserver.disconnect();
        entranceObserver = null;
        gsap.set(skillCards, {
          clearProps: "opacity,visibility,transform",
        });
      }

      if (filterTween) {
        filterTween.kill();
        filterTween = null;
      }

      if (gsap) gsap.killTweensOf(skillCards);
      skillCards.forEach((card) =>
        card.classList.remove("is-filter-animating")
      );

      const matchingCards = skillCards.filter(
        (card) => category === "all" || card.dataset.category === category
      );

      if (!canAnimate) {
        skillCards.forEach((card) => {
          card.hidden = !matchingCards.includes(card);
        });
        restartProgressBars(matchingCards);
        return;
      }

      const visibleCards = skillCards.filter((card) => !card.hidden);
      if (!visibleCards.length || !matchingCards.length) {
        skillCards.forEach((card) => {
          card.hidden = !matchingCards.includes(card);
        });
        restartProgressBars(matchingCards);
        return;
      }

      visibleCards.forEach((card) =>
        card.classList.add("is-filter-animating")
      );
      filterTween = gsap.to(visibleCards, {
        autoAlpha: 0,
        y: 8,
        duration: 0.18,
        stagger: 0.012,
        ease: "power1.in",
        onComplete: () => {
          skillCards.forEach((card) => {
            const shouldShow = matchingCards.includes(card);
            card.hidden = !shouldShow;
            card.classList.toggle("is-filter-animating", shouldShow);
          });
          gsap.set(skillCards, {
            clearProps: "opacity,visibility,transform",
          });
          gsap.set(matchingCards, { autoAlpha: 0, y: 12 });
          restartProgressBars(matchingCards);

          filterTween = gsap.to(matchingCards, {
            autoAlpha: 1,
            y: 0,
            duration: 0.36,
            stagger: 0.045,
            ease: "power2.out",
            onComplete: () => {
              gsap.set(matchingCards, {
                clearProps: "opacity,visibility,transform",
              });
              matchingCards.forEach((card) =>
                card.classList.remove("is-filter-animating")
              );
              filterTween = null;
            },
          });
        },
      });
    };

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        updateFilter(button.dataset.skillFilter);
      });
    });
  }

  const menuButton = document.querySelector(".menu-button");
  const menuClose = document.querySelector(".mobile-menu-close");
  const menuBackdrop = document.getElementById("menuBackdrop");
  const mobileMenu = document.getElementById("mobileMenu");
  const nav = document.querySelector(".nav");

  const toggleMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu?.setAttribute("aria-hidden", String(!open));
    if (mobileMenu) {
      mobileMenu.inert = !open;
    }

    if (open) {
      menuClose?.focus();
    } else {
      menuButton?.focus();
    }
  };

  menuButton?.addEventListener("click", () => toggleMenu(true));
  menuClose?.addEventListener("click", () => toggleMenu(false));
  menuBackdrop?.addEventListener("click", () => toggleMenu(false));
  mobileMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => toggleMenu(false));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("menu-open")) {
      toggleMenu(false);
    }
  });

  if (window.AOS) {
    AOS.init({
      once: true,
      offset: 80,
      duration: 800,
      easing: "ease-in-out",
    });
    setTimeout(() => AOS.refreshHard(), 600);
  }
});

const initAOS = () => {
  if (window.AOS) {
    AOS.init({
      once: true,
      offset: 80,
      duration: 800,
      easing: "ease-in-out",
    });
    setTimeout(() => AOS.refreshHard(), 600);
  }
};

const addDefaultAOSAttributes = () => {
  document.querySelectorAll(".portfolio-card, .service-card, .skills-card, .school-card").forEach((element, index) => {
    if (!element.hasAttribute("data-aos") && !element.classList.contains("reveal")) {
      element.setAttribute("data-aos", index % 2 === 0 ? "zoom-in-up" : "fade-up");
      element.setAttribute("data-aos-delay", `${(index + 1) * 100}`);
    }
  });
};

document.addEventListener("DOMContentLoaded", addDefaultAOSAttributes);

let lenisInstance = null;

// ================= TERMINAL BOOT SEQUENCE =================
(() => {
  const overlay = document.querySelector(".loading-page");
  const output = document.getElementById("terminalOutput");
  const root = document.documentElement;
  const shouldRun = root.classList.contains("boot-pending");
  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = [
    "INITIALIZING SADEV.SYSTEM...",
    "LOADING DEVELOPER PROFILE...",
    "CHECKING SYSTEM INTEGRITY... OK",
    "PORTFOLIO ENVIRONMENT READY",
    "ACCESS GRANTED // WELCOME",
  ];
  let completed = false;
  let watchdogId;

  const wait = (milliseconds) =>
    new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  const revealPage = () => {
    overlay?.remove();
    root.classList.remove("boot-pending");
    document.body.classList.remove("no-scroll");
    document.body.classList.add("loaded");
    lenisInstance?.start();

    try {
      initAOS();
    } catch (error) {
      console.error("Could not refresh page animations after the boot sequence.", error);
    }

    const bgVideo = document.querySelector(".bg-video");
    if (bgVideo) {
      bgVideo.play().catch(() => {});
    }
  };

  const finishLoading = () => {
    if (completed) {
      return;
    }

    completed = true;
    window.clearTimeout(watchdogId);

    if (shouldRun && overlay) {
      overlay.classList.add("is-closing");
      window.setTimeout(revealPage, reducedMotion ? 180 : 950);
    } else {
      revealPage();
    }
  };

  const runSequence = async () => {
    if (!shouldRun || !overlay) {
      finishLoading();
      return;
    }

    watchdogId = window.setTimeout(finishLoading, 15000);

    try {
      if (!output) {
        throw new Error("Terminal output element is missing.");
      }

      const cursor = document.createElement("span");
      cursor.className = "terminal-cursor";
      cursor.setAttribute("aria-hidden", "true");

      const cursorRow = document.createElement("div");
      cursorRow.className = "terminal-cursor-row";
      cursorRow.appendChild(cursor);

      for (let index = 0; index < lines.length; index += 1) {
        const row = document.createElement("div");
        row.className = "terminal-line";

        const number = document.createElement("span");
        number.className = "terminal-number";
        number.textContent = `>${String(index + 1).padStart(2, "0")}`;

        const message = document.createElement("span");
        message.className = "terminal-message";
        row.append(number, message);
        output.appendChild(row);
        output.appendChild(cursorRow);

        if (reducedMotion) {
          message.textContent = lines[index];
        } else {
          let typedMessage = "";
          for (const character of lines[index]) {
            typedMessage += character;
            message.textContent = typedMessage;
            await wait(24);
          }

          if (index < lines.length - 1) {
            await wait(180);
          }
        }
      }

      await wait(reducedMotion ? 0 : 900);
      finishLoading();
    } catch (error) {
      console.error("Terminal boot sequence failed; revealing the portfolio.", error);
      finishLoading();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runSequence, { once: true });
  } else {
    runSequence();
  }
})();

// ================= SAFETY: AOS REFRESH ON RESIZE =================
window.addEventListener("resize", () => {
  if (window.AOS) {
    AOS.refresh();
  }
});


//svg2

document.addEventListener("DOMContentLoaded", () => {

  const sec2 = document.querySelector(".sec2");
  const cover = document.querySelector(".svg-cover");

  if (!sec2 || !cover) {
    return;
  }

  window.addEventListener("scroll", () => {

    const rect = sec2.getBoundingClientRect();

    const windowHeight = window.innerHeight;
    const sectionHeight = sec2.offsetHeight;

    // 🔥 REAL sticky-safe progress
    let progress = (windowHeight - rect.top) / (windowHeight + sectionHeight);

    progress = Math.min(Math.max(progress, 0), 1);

    // smooth feel
    progress = progress * progress;

    // fill / drain
    cover.style.transform = `translateY(${-progress * 100}%)`;

  });

});

const navLinks = document.querySelectorAll(".nav-link");

const sectionIds = [
    "top",
    "Portfolio",
    "About",
    "Services",
    "Skills",
    "Approach",
    "Contact"
];

const sections = sectionIds
    .map(id => document.getElementById(id))
    .filter(Boolean);


function updateActiveNav() {

    const navHeight = 100;
    const scrollPosition = window.scrollY + navHeight;

    let current = "top";

    sections.forEach(section => {

        const sectionTop =
            section.getBoundingClientRect().top + window.scrollY;

        if (scrollPosition >= sectionTop) {
            current = section.id;
        }

    });

    navLinks.forEach(link => {

        const href = link.getAttribute("href");

        link.classList.toggle(
            "active",
            href === `#${current}`
        );

    });
}


window.addEventListener("scroll", updateActiveNav, {
    passive: true
});

window.addEventListener("load", () => {
    updateActiveNav();

    setTimeout(updateActiveNav, 500);
    setTimeout(updateActiveNav, 1000);
});

// service card animation

const serviceCards = document.querySelectorAll(".service-card");

serviceCards.forEach(card => {

    card.addEventListener("mousemove", (e) => {

        const rect = card.getBoundingClientRect();

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        card.style.setProperty("--mouse-x", `${x}px`);
        card.style.setProperty("--mouse-y", `${y}px`);

    });

    card.addEventListener("mouseleave", () => {

        card.style.setProperty("--mouse-x", "50%");
        card.style.setProperty("--mouse-y", "50%");

    });

});

//scroll

/* =========================================
   SMOOTH MOMENTUM SCROLL
========================================= */

if (typeof Lenis !== "undefined") {
    lenisInstance = new Lenis({
        duration: 1.4,

        // Ease out slowly when fingers leave the touchpad
        easing: (t) => 1 - Math.pow(1 - t, 4),

        // Trackpad / mouse wheel
        smoothWheel: true,

        // Keep touch scrolling smooth on mobile devices
        syncTouch: true,

        // Slightly slower, smoother movement
        wheelMultiplier: 0.8,

        touchMultiplier: 1,

        infinite: false
    });

    if (document.documentElement.classList.contains("boot-pending")) {
        lenisInstance.stop();
    }

    function smoothScroll(time) {
        lenisInstance.raf(time);
        requestAnimationFrame(smoothScroll);
    }

    requestAnimationFrame(smoothScroll);
} else {
    console.error("Lenis did not load; using native scrolling.");
}

const initializeScrollAnimations = () => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (!gsap || !ScrollTrigger) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);
    lenisInstance?.on("scroll", ScrollTrigger.update);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.utils.toArray(".editorial-media img").forEach((image) => {
            const media = image.closest(".editorial-media");

            if (!media) {
                return;
            }

            media.classList.add("is-parallax");

            gsap.fromTo(
                image,
                { yPercent: -6 },
                {
                    yPercent: 6,
                    ease: "none",
                    scrollTrigger: {
                        trigger: media,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true,
                    },
                }
            );
        });
    }

    const hero = document.querySelector(".sec1");

    if (hero) {
        gsap.matchMedia().add(
            {
                motion: "(prefers-reduced-motion: no-preference)",
                heroUsesMe3: [
                    "(min-width: 701px) and (max-width: 900px)",
                    "(min-width: 1101px)",
                    "(min-width: 901px) and (max-width: 1100px) and (orientation: landscape)",
                ].join(", "),
            },
            ({ conditions }) => {
                if (!conditions.motion || !conditions.heroUsesMe3) {
                    return;
                }

                return gsap.fromTo(
                    hero,
                    { "--hero-parallax-y": "0%" },
                    {
                        "--hero-parallax-y": "8%",
                        ease: "none",
                        scrollTrigger: {
                            trigger: hero,
                            start: "top bottom",
                            end: "bottom top",
                            scrub: 0.8,
                        },
                    }
                );
            }
        );
    }

    window.addEventListener("load", () => ScrollTrigger.refresh(), {
        once: true,
    });
};

initializeScrollAnimations();


/* ================= DISABLE IMAGE DRAGGING ================= */

document.addEventListener("DOMContentLoaded", () => {

    // Disable dragging for all images
    document.querySelectorAll("img").forEach((img) => {
        img.setAttribute("draggable", "false");

        img.addEventListener("dragstart", (event) => {
            event.preventDefault();
        });
    });

    // Also prevent dragging images added later
    document.addEventListener("dragstart", (event) => {
        if (event.target.closest("img")) {
            event.preventDefault();
        }
    }, true);

});


// ================= DISABLE IMAGE SAVING =================

document.addEventListener("contextmenu", function (event) {
    if (event.target.closest("img")) {
        event.preventDefault();
        event.stopPropagation();
    }
}, true);

// Prevent dragging images
document.addEventListener("dragstart", function (event) {
    if (event.target.closest("img")) {
        event.preventDefault();
    }
}, true);

// Disable image dragging
document.querySelectorAll("img").forEach((img) => {
    img.setAttribute("draggable", "false");
});
