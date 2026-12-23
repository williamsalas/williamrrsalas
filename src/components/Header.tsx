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
        On Redfin's search team, working on two of its most visited pages:
        search and home details
      </small>
      <ProjectCarousel navigate={navigate} />
    </>
  );
}
