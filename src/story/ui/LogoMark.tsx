import { LOGO_HEIGHT, LOGO_PATH, LOGO_WIDTH } from "../logo";

export function LogoMark() {
  return (
    <svg className="mark" viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`} aria-hidden="true">
      <path d={LOGO_PATH} />
    </svg>
  );
}
