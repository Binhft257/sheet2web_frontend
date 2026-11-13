"use client";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getGoogleConnections } from "@/src/services/google-connection.service";

export default function useGoogleConnections() {
  const { data: session, status } = useSession();
  return useQuery({
    queryKey: ["google-connections", session?.user.id ?? "anonymous"],
    queryFn: getGoogleConnections,
    enabled: status === "authenticated",
    retry: false,
  });
}
