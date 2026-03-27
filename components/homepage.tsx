'use client';

import StudyPlannerHero from "./ui/hero";

export default function HomePage() {
    return (
        <div className="relative w-full h-screen overflow-hidden bg-[#060a0f] text-white">
            <StudyPlannerHero onStart={() => window.location.href = '/dashboard'} />
        </div>
    );
}