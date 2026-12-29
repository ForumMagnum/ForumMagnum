import React from "react";
import classNames from 'classnames';
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import CloudinaryImage2 from "@/components/common/CloudinaryImage2";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import { Link } from "@/lib/reactRouterWrapper";
import { breakpoints } from "@/lib/breakpoints";

const styles = defineStyles("PetrovStoryMobileBanner", (theme: ThemeType) => ({
  root: {
    display: "none",
    [breakpoints.down(1400)]: {
      display: "block",
    },
  },
  link: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "flex-start",
    height: 200,
    position: "relative",
    zIndex: 1,
    [breakpoints.down('sm')]: {
      justifyContent: "flex-end",
      marginTop: -20,
      height: 380,
    },
  },
  title: {
    textTransform: "uppercase",
    fontSize: 52,
    marginBottom: -20,
    [breakpoints.down('sm')]: {
      marginBottom: -12,
      fontSize: 42,
    },
  },
  subtitle: {
    fontSize: 24,
    marginBottom: -10,
    [breakpoints.down('sm')]: {
      fontSize: 20,
    },
  },
  imageColumn: {
    position: "fixed",
    top: 0,
    left: 0,
    right: -100,
    bottom: 0,
  },
  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "right",
    opacity: 0.5,
  },
}));

export default function PetrovStoryMobileBanner() {
  const classes = useStyles(styles);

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

  return <div className={classes.root} style={{ opacity }}>
    <SingleColumnSection> 
      <Link to="/petrov/ceremony" className={classes.link}>
        <h1 className={classNames("font-header", classes.title)}>Petrov Day</h1>
        <h1 className={classNames("font-header", classes.subtitle)}>The Day the World Nearly Ended</h1>
      </Link>
    </SingleColumnSection>
    <div className={classes.imageColumn}>
      <CloudinaryImage2 
        loading="lazy"
        className={classes.image}
        publicId="petrovBig_cblm82"
        darkPublicId={"petrovBig_cblm82"}
      />
    </div>
  </div>
}
