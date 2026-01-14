
"use client";

import React from "react";

const LoadingLines: React.FC = () => {
  const letters = "Prospectando...".split("");

  return (
    <div className="loading-lines-container">
      {/* Animated letters */}
      {letters.map((letter, idx) => (
        <span
          key={idx}
          className="loading-lines-letter"
          style={{ animationDelay: `${0.1 + idx * 0.105}s` }}
        >
          {letter}
        </span>
      ))}

      {/* Loader background */}
      <div className="loading-lines-background">
        <div className="loading-lines-gradient-mask" />
      </div>
    </div>
  );
};

export default LoadingLines;
