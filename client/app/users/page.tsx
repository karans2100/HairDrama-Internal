
import { Suspense } from "react";
import UsersPage from "@/components/users-page"; // <-- move UsersPage to its own file

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <UsersPage />
    </Suspense>
  );
}
