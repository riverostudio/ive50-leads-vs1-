
import { cn } from "@/lib/utils";

export const AiLoader = () => {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <div className="loader-wrapper">
        <span className="loader-letter">G</span>
        <span className="loader-letter">e</span>
        <span className="loader-letter">n</span>
        <span className="loader-letter">e</span>
        <span className="loader-letter">r</span>
        <span className="loader-letter">a</span>
        <span className="loader-letter">n</span>
        <span className="loader-letter">d</span>
        <span className="loader-letter">o</span>
        <div className="loader"></div>
      </div>
    </div>
  );
};
