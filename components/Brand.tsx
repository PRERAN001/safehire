import Link from "next/link";
import Image from "next/image";

export default function Brand() {
  return (
    <Link href="/" className="brand">
      <Image src="/safehire.svg" alt="" width={32} height={32} unoptimized />
      SafeHire
    </Link>
  );
}
