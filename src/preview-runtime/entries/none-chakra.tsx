import * as chakra from "@chakra-ui/react";
import { start } from "../main";

start({
  modules: { "@chakra-ui/react": chakra },
  Wrap: ({ children }) => (
    <chakra.ChakraProvider value={chakra.defaultSystem}>
      {children}
    </chakra.ChakraProvider>
  ),
});
