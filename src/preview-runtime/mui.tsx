import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import GlobalStyles from "@mui/material/GlobalStyles";
import Link from "@mui/material/Link";
import OutlinedInput from "@mui/material/OutlinedInput";
import Paper from "@mui/material/Paper";
import {
  createTheme,
  StyledEngineProvider,
  ThemeProvider,
} from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useMemo } from "react";
import { themeOptions } from "@/features/generation/adapters/mui";
import type { Stack } from "./main";

const parts = {
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  Link,
  OutlinedInput,
  Paper,
  Typography,
};

export const modules = Object.fromEntries(
  Object.entries(parts).map(([name, part]) => [
    `@mui/material/${name}`,
    { __esModule: true, default: part },
  ]),
);

export const wrap = (layered: boolean): Stack["Wrap"] =>
  function MuiProviders({ tokens, theme, children }) {
    const muiTheme = useMemo(() => {
      const options = themeOptions(tokens);
      return createTheme({
        ...options,
        palette: { ...options.palette, mode: theme },
      });
    }, [tokens, theme]);
    const provided = <ThemeProvider theme={muiTheme}>{children}</ThemeProvider>;
    return layered ? (
      <StyledEngineProvider enableCssLayer>
        <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
        {provided}
      </StyledEngineProvider>
    ) : (
      provided
    );
  };
