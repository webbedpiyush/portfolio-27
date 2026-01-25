import React from "react";
import { Stack, Typography } from "@mui/joy";
import type { TypographyProps } from "@mui/joy";

import type{ SxProps, TextColor } from "@mui/joy/styles/types";
import Meta from "@/components/Meta";
import { ParallaxProvider } from "react-scroll-parallax";
import Details from "@/assets/Details";

export function ATypography({
  children,
  href = "#",
  target = "_blank",
  textColor = "inherit",
  sx = {},
  ...props
}: {
  children: React.ReactNode;
  href?: string;
  target?: string;
  textColor?: TextColor;
  sx?: SxProps;
} & TypographyProps) {
  return (
    <Typography
      component="a"
      href={href}
      target={target}
      textColor={textColor}
      sx={{
        textDecoration: "dotted underline",
        "&:hover": {
          textDecoration: "underline",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  );
}

export default function Landing() {
  return (
    <ParallaxProvider>
      <Meta title={`Home • ${Details.name.first} ${Details.name.last}`} />
      <Stack overflow="hidden">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            width: "100vw",
          }}
        >
          We are working on this.
        </div>
      </Stack>
    </ParallaxProvider>
  );
}