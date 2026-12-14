// The three visible walls of the study, drawn in the same projection as the plan.
export default function RoomMark() {
  return (
    <svg
      className="room-mark"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 10 16 3 30 10v12l-14 7L2 22zM16 3v12L2 22m14-7 14 7M16 24v5" />
      <path className="room-mark-window" d="m6 12 6-3v5l-6 3zm14-2 7 3m-7 1 7 3" />
    </svg>
  )
}
