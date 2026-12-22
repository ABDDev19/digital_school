import { BookOpenCheck, Lightbulb, Sparkles, Trophy } from "lucide-react";

export default function AuthArtwork() {
  return (
    <div className="auth-learning-art" aria-hidden="true">
      <div className="auth-art-halo" />
      <div className="auth-art-ring" />
      <div className="auth-art-bubble auth-art-bubble-book">
        <BookOpenCheck size={24} />
      </div>
      <div className="auth-art-bubble auth-art-bubble-light">
        <Lightbulb size={23} />
      </div>
      <div className="auth-art-bubble auth-art-bubble-trophy">
        <Trophy size={22} />
      </div>
      <div className="auth-art-bubble auth-art-bubble-spark">
        <Sparkles size={20} />
      </div>
      <svg className="auth-art-student" viewBox="0 0 300 300" fill="none">
        <ellipse
          cx="150"
          cy="277"
          rx="66"
          ry="11"
          fill="#234F53"
          fillOpacity=".16"
        />
        <path
          d="M116 207 96 254c-4 9 3 17 12 16l41-7 40 7c9 1 16-7 12-16l-20-47h-65Z"
          fill="#5964A8"
        />
        <path
          d="m120 235-22 28c-5 7-1 16 8 16h34l13-31-33-13Zm58 0 22 28c5 7 1 16-8 16h-34l-13-31 33-13Z"
          fill="#253B53"
        />
        <path
          d="M126 116c-24 8-39 32-37 61l4 41c1 13 12 22 25 22h64c13 0 24-9 25-22l4-41c2-29-13-53-37-61l-24 14-24-14Z"
          fill="url(#auth-shirt)"
        />
        <path
          d="m126 119 24 16 24-16 14 13-18 23-20-11-20 11-18-23 14-13Z"
          fill="#FFF4CE"
        />
        <path
          d="M100 153c-14 6-24 18-26 34l-4 30c-1 8 5 14 12 14 6 0 11-4 12-10l9-34 13-14-16-20Zm100 0c14 6 24 18 26 34l4 30c1 8-5 14-12 14-6 0-11-4-12-10l-9-34-13-14 16-20Z"
          fill="#F5B990"
        />
        <path d="M139 93h22v29a11 11 0 0 1-22 0V93Z" fill="#E9A67D" />
        <circle cx="150" cy="76" r="43" fill="#F7C49E" />
        <path
          d="M108 75c-4-29 14-51 42-51 25 0 42 18 42 43-9-1-17-5-23-12-13 13-36 20-61 20v-1Z"
          fill="#263D4A"
        />
        <path
          d="M122 79a4 4 0 1 0 0 .1m56-.1a4 4 0 1 0 0 .1"
          stroke="#2B4148"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M139 96c7 7 16 7 23 0"
          stroke="#AD5F5B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="124" cy="91" r="5" fill="#F09A8B" fillOpacity=".5" />
        <circle cx="176" cy="91" r="5" fill="#F09A8B" fillOpacity=".5" />
        <path
          d="M97 188c-8 7-13 16-15 27m121-27c8 7 13 16 15 27"
          stroke="#F5B990"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M104 177c18-12 37-17 46-17s28 5 46 17l-10 42h-72l-10-42Z"
          fill="#FFF8E8"
        />
        <path
          d="M111 180c12-7 26-11 39-11s27 4 39 11l-8 30h-62l-8-30Z"
          fill="#F6C84F"
        />
        <path
          d="M122 191h56v4h-56zm0 9h48v3h-48z"
          fill="#B27E18"
          fillOpacity=".7"
        />
        <defs>
          <linearGradient
            id="auth-shirt"
            x1="103"
            y1="119"
            x2="205"
            y2="235"
            gradientUnits="userSpaceOnUse">
            <stop stopColor="#11A0A0" />
            <stop offset="1" stopColor="#08777C" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
