"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Footer } from "@/components/footer";
import useStore from "@/stores/authStore";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function HomePage() {
  const routeMap = {
    Users: "/users",
    "MR Department": "/procurement/departments",
    "MR Type": "/procurement/types",
    "MR Reason": "/procurement/reasons",
    "MR Location": "/procurement/locations",
  };

  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const checkValidation = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
  };

  useEffect(() => {
    checkValidation();
  }, []);

  return (
    <>
      <div className="flex flex-wrap justify-center items-start min-h-[90vh] overflow-y-auto p-4 gap-4">
        {Object.entries(routeMap).map(([title, path]) => (
          <Link
            key={title}
            href={path}
            className="w-full sm:w-[45%] md:w-[30%] lg:w-[22%] no-underline"
          >
            <Card className="h-40 cursor-pointer hover:shadow-lg transition-shadow duration-300 rounded-2xl p-4">
              <CardContent>
                <h2 className="text-xl font-semibold text-center">{title}</h2>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <Footer />
    </>
  );
}
