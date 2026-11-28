"use client";

import { use } from "react";
import { SetEditor } from "@/components/SetEditor";

export default function EditSetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <SetEditor setId={id} />;
}
