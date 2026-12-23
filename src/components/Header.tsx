import { ProjectCarousel } from "./ProjectCarousel.tsx";

interface HeaderProps {
  navigate: (to: string) => void;
}

export function Header({ navigate }: HeaderProps) {
  return (
    <>
      <h2>Hi, I'm William Salas 👋</h2>
      <small>Software developer from Southern California</small>
      <small>
        Part of Redfin's search team building the site's most visited pages,
        search and home details
      </small>
      <ProjectCarousel navigate={navigate} />
    </>
  );
}
