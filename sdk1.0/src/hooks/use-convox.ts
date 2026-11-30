import { useContext } from "react";
import { ConvoxContext } from "../components/convox-provider";

export function useConvox() {
  const context = useContext(ConvoxContext);
  if (!context) {
    throw new Error("useConvox must be used within <ConvoxProvider />.");
  }
  return context;
}

export function useOptionalConvox() {
  return useContext(ConvoxContext);
}
