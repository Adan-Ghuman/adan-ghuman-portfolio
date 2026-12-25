import { useEffect } from "react";
import { startStory } from "@/story/director";
import { BottomBar } from "@/story/ui/BottomBar";
import { Contact, Footer } from "@/story/ui/Contact";
import { Header } from "@/story/ui/Header";
import { Journey, RouteBar } from "@/story/ui/Journey";
import { Numbers } from "@/story/ui/Numbers";
import { Opening } from "@/story/ui/Opening";
import { Projects } from "@/story/ui/Projects";
import { Skills } from "@/story/ui/Skills";
import { Splash } from "@/story/ui/Splash";

function App() {
  useEffect(() => startStory(), []);

  return (
    <>
      <canvas className="world" data-world aria-hidden="true" />
      <Splash />
      <Header />
      <main>
        <Opening />
        <Journey />
        <Numbers />
        <Skills />
        <Projects />
        <Contact />
      </main>
      <Footer />
      <RouteBar />
      <BottomBar />
    </>
  );
}

export default App;
