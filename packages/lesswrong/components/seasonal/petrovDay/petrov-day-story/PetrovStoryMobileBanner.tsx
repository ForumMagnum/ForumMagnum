import React from "react";
import CloudinaryImage2 from "@/components/common/CloudinaryImage2";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import { Link } from "@/lib/reactRouterWrapper";

export default function PetrovStoryMobileBanner() {
  // Fade out banner as user scrolls down
  const [opacity, setOpacity] = React.useState(1);

  React.useEffect(() => {
    const handleScroll = () => {
      const maxDistance = 400; // px scrolled before fully transparent
      const scrolled = window.scrollY;
      const nextOpacity = Math.max(0, 1 - (scrolled / maxDistance));
      setOpacity(nextOpacity);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <div className="hidden max-[1400px]:block" style={{ opacity }}>
    <SingleColumnSection> 
      <Link to="/petrov/ceremony" className="relative z-1 flex h-[200px] flex-col items-start justify-center max-md:-mt-5 max-md:h-[380px] max-md:justify-end">
        <h1 className="-mb-5 font-header text-[52px] uppercase max-md:-mb-3 max-md:text-[42px]">Petrov Day</h1>
        <h1 className="-mb-2.5 font-header text-[24px] max-md:text-[20px]">The Day the World Nearly Ended</h1>
      </Link>
    </SingleColumnSection>
    <div className="fixed inset-y-0 -right-[100px] left-0">
      <CloudinaryImage2 
        loading="lazy"
        className="h-full w-full object-cover object-right opacity-50"
        publicId="petrovBig_cblm82"
        darkPublicId={"petrovBig_cblm82"}
      />
    </div>
  </div>
}
