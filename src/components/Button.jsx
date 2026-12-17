import { Link } from "react-router-dom";

export default function Button({
  children,
  to,
  onClick,
  variant = "primary",
  size = "",
  type = "button",
  icon: Icon,
  className = "",
  ...props
}) {
  const classes = `button button-${variant} ${size ? `button-${size}` : ""} inline-flex items-center justify-center gap-2 font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6654a6] ${className}`;
  return to ? (
    <Link className={classes} to={to} {...props}>
      {children}
      {Icon && <Icon size={17} />}
    </Link>
  ) : (
    <button className={classes} type={type} onClick={onClick} {...props}>
      {children}
      {Icon && <Icon size={17} />}
    </button>
  );
}
