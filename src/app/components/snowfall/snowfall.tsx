import {useEffect, useRef, useState, type CSSProperties} from "react";
import {useTranslation} from "react-i18next";
import {FaSnowflake} from "react-icons/fa";
import {createPortal} from "react-dom";
import {startSnowAccumulation} from "./snowfall-accumulation.ts";

const createFlakes = () => Array.from({length: 48}, (_, index) => {
    const size = 4 + (index * 7) % 10;

    return {
        left: `${(index * 37.7) % 100}%`,
        size: `${size}px`,
        duration: `${12 + (index * 3.7) % 16}s`,
        // Positive delays let every flake enter through the top instead of starting mid-fall.
        delay: `${(index * 0.73) % 6}s`,
        drift: `${(Math.random() - 0.5) * 220}px`,
        opacity: 0.25 + ((index * 7) % 35) / 100,
        // Six of 48 flakes wave; the mobile subset keeps the same proportion.
        wave: index % 8 === 0,
        waveAmplitude: `${index % 8 === 0 ? (16 + Math.random() * 26) * (Math.random() < 0.5 ? -1 : 1) : 0}px`,
        waveDuration: `${4 + Math.random() * 4}s`,
        melts: size <= 7,
    };
});

const SnowfallParticles = () => {
    // Keep paths stable during re-renders, and generate fresh paths after restarting.
    const [flakes] = useState(createFlakes);
    const rootRef = useRef<HTMLDivElement>(null);
    const settledRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!rootRef.current || !settledRef.current) return;
        return startSnowAccumulation(rootRef.current, settledRef.current);
    }, []);

    return (
        <div className="snowfall" aria-hidden="true" ref={rootRef}>
            <div className="snowfall__settled-layer" ref={settledRef}/>
            {flakes.map((flake, index) => (
                <span
                    key={index}
                    className={`snowfall__flake${flake.wave ? ' snowfall__flake--wave' : ''}${flake.melts ? ' snowfall__flake--melting' : ''}`}
                    style={{
                        '--snow-left': flake.left,
                        '--snow-size': flake.size,
                        '--snow-duration': flake.duration,
                        '--snow-delay': flake.delay,
                        '--snow-drift': flake.drift,
                        '--snow-opacity': flake.opacity,
                        '--snow-wave-amplitude': flake.waveAmplitude,
                        '--snow-wave-duration': flake.waveDuration,
                    } as CSSProperties}
                >
                    <span className="snowfall__motion">
                        <FaSnowflake/>
                    </span>
                </span>
            ))}
        </div>
    );
};

export const Snowfall = () => {
    const [isDecember, setIsDecember] = useState(() => new Date().getMonth() === 11);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;

        const scheduleNextCheck = () => {
            const now = new Date();
            const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
            timer = setTimeout(checkSeason, midnight.getTime() - now.getTime());
        };

        const checkSeason = () => {
            clearTimeout(timer);
            setIsDecember(new Date().getMonth() === 11);
            scheduleNextCheck();
        };

        // Update at local midnight, including when the page stays open across months.
        scheduleNextCheck();
        document.addEventListener('visibilitychange', checkSeason);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', checkSeason);
        };
    }, []);

    return isDecember ? <SnowfallEffect/> : null;
};

const SnowfallEffect = () => {
    const [enabled, setEnabled] = useState(true);
    const {t} = useTranslation();
    const label = t(enabled ? 'snowfall.stop' : 'snowfall.start');

    return createPortal(
        <>
            {enabled && <SnowfallParticles/>}
            <button
                type="button"
                className="snowfall-toggle"
                onClick={() => setEnabled(value => !value)}
                aria-label={label}
                title={label}
                aria-pressed={enabled}
            >
                <FaSnowflake aria-hidden="true"/>
            </button>
        </>,
        document.body,
    );
};
