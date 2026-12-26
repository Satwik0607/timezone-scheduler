import { Suspense } from "react";
import JoinForm from "./join-form";

export const instant = false;

export default function JoinRoomPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <JoinForm />
    </Suspense>
  );
}