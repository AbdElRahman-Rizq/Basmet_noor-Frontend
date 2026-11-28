const logoModules = import.meta.glob<string>('../assets/logo.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

const logoUrl: string | undefined = Object.values(logoModules)[0]

interface LogoProps {
  className?: string
}

export function Logo({ className = 'h-10 w-auto' }: LogoProps) {
  if (logoUrl) {
    return <img src={logoUrl} alt="بصمة نور" className={className} />
  }
  return <span className="text-xl font-black text-bn-green-dark">بصمة نور</span>
}
