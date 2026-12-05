import React from "react";
import "./thinking-robot.css";

export function ThinkingRobot() {
  return (
    <span className="thinking-robot" aria-hidden="true">
      <span className="robot-shadow" />
      <span className="robot-head">
        <i className="robot-antenna" />
        <span className="robot-face">
          <i />
          <i />
        </span>
      </span>
    </span>
  );
}
