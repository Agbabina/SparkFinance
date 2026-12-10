import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useNavigate } from "react-router-dom";

gsap.registerPlugin(useGSAP);

const BACK = { y: -36, z: -140, opacity: 0.4 };

function EdgeDockButton() {
    const navigate = useNavigate();
    const containerRef = useRef<HTMLDivElement>(null);
    const primaryBtnRef = useRef<HTMLButtonElement>(null);
    const secondaryBtnRef = useRef<HTMLButtonElement>(null);

    const swapped = useRef(false);
    const busy = useRef(true); // locked until the intro finishes

    const { contextSafe } = useGSAP(
        () => {
            const primary = primaryBtnRef.current!;
            const secondary = secondaryBtnRef.current!;
            const width = () => containerRef.current!.offsetWidth;

            gsap.set([primary, secondary], {
                left: "50%",
                top: "50%",
                xPercent: -50,
                yPercent: -50,
                transformPerspective: 800,
                force3D: true,
            });

            gsap.set(secondary, { ...BACK, opacity: 0, zIndex: 1 });
            gsap.set(primary, {
                x: () => -width() * 0.5,
                rotation: -90,
                opacity: 0,
                zIndex: 10,
            });

            gsap.timeline({ onComplete: () => { busy.current = false; } })
                .to(primary, { x: 0, duration: 2.2, ease: "power2.out" })
                .to(primary, { opacity: 1, duration: 0.6, ease: "sine.out" }, 0)
                .to(primary, { rotation: 0, duration: 1.6, ease: "sine.inOut" }, 0.4)
                .to(secondary, { opacity: BACK.opacity, duration: 0.8, ease: "sine.out" }, "-=0.6");
        },
        { scope: containerRef }
    );

    // GSAP contextSafe scopes animation work to this component's lifecycle.
    // eslint-disable-next-line react-hooks/refs
    const handlePrimaryClick = contextSafe(() => {
        if (busy.current || swapped.current) return;
        busy.current = true;
        swapped.current = true; // one-way: never goes back

        const front = primaryBtnRef.current!;
        const back = secondaryBtnRef.current!;

        gsap.timeline({ onComplete: () => { busy.current = false; } })
            .to(front, { y: -70, z: 40, duration: 0.6, ease: "sine.out" })
            .to(back, { y: 0, z: 0, opacity: 1, duration: 0.9, ease: "power2.inOut" }, "<0.15")
            .set(front, { zIndex: 1, pointerEvents: "none" }, ">-0.4")
            .set(back, { zIndex: 10 }, "<")
            .to(front, { ...BACK, duration: 1, ease: "sine.inOut" }, "<");
    });

    // Fade the whole dock screen out, then hand over to the landing page
    // eslint-disable-next-line react-hooks/refs
    const handleSecondaryClick = contextSafe(() => {
        if (!swapped.current || busy.current) return;
        busy.current = true;

        gsap.timeline({ onComplete: () => navigate("/landing") })
            .to(secondaryBtnRef.current, { scale: 1.08, duration: 0.25, ease: "power2.out" })
            .to(containerRef.current, { opacity: 0, scale: 0.97, duration: 0.8, ease: "sine.inOut" });
    });

    return (
        <div
            ref={containerRef}
            className="relative w-full h-screen overflow-hidden bg-white"
        >
            <button
                ref={primaryBtnRef}
                onClick={handlePrimaryClick}
                className="absolute px-8 py-4 rounded-xl text-white font-bold shadow-lg whitespace-nowrap will-change-transform"
                style={{ background: "var(--accent-gradient)" }}
            >
                Create Transaction
            </button>

            <button
                ref={secondaryBtnRef}
                onClick={handleSecondaryClick}
                className="absolute px-8 py-4 rounded-xl bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-500/30 whitespace-nowrap will-change-transform"
            >
                View Landing Page
            </button>
        </div>
    );
}

export default EdgeDockButton;
