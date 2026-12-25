/** The sections in the menu, in page order. */
export const links = ["About", "Experience", "Skills", "Projects", "Contact"].map((label) => ({ label, href: `#${label.toLowerCase()}` }));
