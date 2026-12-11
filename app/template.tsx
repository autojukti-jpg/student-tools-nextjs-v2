// পাতা বদলালে হালকা fade (শুধু opacity — transform দিলে ভেতরের fixed/sticky ভেঙে যায়)।
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
