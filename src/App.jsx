import { useState, useRef } from "react";
import {
  WagmiProvider,
  createConfig,
  useAccount,
  useConnect,
  useDisconnect,
  useReadContract,
  useWriteContract,
} from "wagmi";
import { injected } from "wagmi/connectors";
import { http, parseEther } from "viem";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import dailyStreakHeader from "./assets/daily-streak-header-text.png";
import walletConnectButton from "./assets/wallet-connect-button.png";
import walletDisconnectButton from "./assets/wallet-disconnect-button.png";
import checkInButton from "./assets/check-in-button.png";
import streakBackground from "./assets/streak-background.png";
import backgroundMusic from "./assets/background-music.mp3";

const contractAddress = "0xC833b77D181a41b2da2ff089EDFFe25a6cAf1ED3";

const nsimFont = {
  fontFamily: '"NSimSun", "SimSun", serif',
};

const streakColor = "#ff9955";

const imageButtonStyle = {
  width: "340px",
  maxWidth: "90%",
  cursor: "pointer",
  display: "block",
  margin: "0 auto 18px auto",
  transition: "transform 0.15s ease",
};

const smallImageButtonStyle = {
  ...imageButtonStyle,
  width: "210px",
};

const monadTestnet = {
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: {
    name: "MON",
    symbol: "MON",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://testnet-rpc.monad.xyz"],
    },
  },
};

const abi = [
  {
    inputs: [],
    name: "checkIn",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ name: "userAddress", type: "address" }],
    name: "getStreak",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "", type: "address" }],
    name: "users",
    outputs: [
      { name: "streak", type: "uint256" },
      { name: "lastCheckIn", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
];

const config = createConfig({
  chains: [monadTestnet],
  connectors: [injected()],
  transports: {
    [monadTestnet.id]: http("https://testnet-rpc.monad.xyz"),
  },
});

const queryClient = new QueryClient();

function StreakApp() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { writeContractAsync, isPending } = useWriteContract();

  const [txHash, setTxHash] = useState("");
  const audioRef = useRef(null);

  const { data: streak, refetch } = useReadContract({
    address: contractAddress,
    abi,
    functionName: "getStreak",
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(address),
    },
  });

  const { data: userData, refetch: refetchUserData } = useReadContract({
    address: contractAddress,
    abi,
    functionName: "users",
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(address),
    },
  });

  const lastCheckIn = userData?.[1] ? Number(userData[1]) : 0;
  const now = Math.floor(Date.now() / 1000);

  const checkedInToday =
    lastCheckIn !== 0 && now < lastCheckIn + 24 * 60 * 60;

  const nextCheckInTime = lastCheckIn + 24 * 60 * 60;
  const secondsUntilNext = Math.max(nextCheckInTime - now, 0);
  const hoursUntilNext = Math.floor(secondsUntilNext / 3600);
  const minutesUntilNext = Math.floor((secondsUntilNext % 3600) / 60);

  function handleImageHover(e) {
    e.currentTarget.style.transform = "scale(1.03)";
  }

  function handleImageOut(e) {
    e.currentTarget.style.transform = "scale(1)";
  }

  function handleConnect() {
    if (audioRef.current) {
      audioRef.current.volume = 0.4;
      audioRef.current.play().catch(() => {});
    }

    connect({ connector: injected() });
  }

  async function handleCheckIn() {
    try {
      const hash = await writeContractAsync({
        address: contractAddress,
        abi,
        functionName: "checkIn",
        value: parseEther("1"),
      });

      setTxHash(hash);

      setTimeout(() => {
        refetch();
        refetchUserData();
      }, 3000);
    } catch (error) {
      console.error(error);
      alert("Check-in failed. You may have already checked in today.");
    }
  }

  return (
    <div
      style={{
        backgroundColor: "transparent",
        minHeight: "100vh",
        width: "100%",
        paddingTop: "30px",
        paddingBottom: "40px",
      }}
    >
      <audio ref={audioRef} src={backgroundMusic} loop preload="auto" />

      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <img
          src={streakBackground}
          alt="Daily Streak Background"
          style={{
            width: "100%",
            height: "auto",
            display: "block",
          }}
        />

        <div
          style={{
            position: "absolute",
            top: "6%",
            left: "5%",
            width: "62%",
            textAlign: "center",
          }}
        >
          <img
            src={dailyStreakHeader}
            alt="Daily Streak"
            style={{
              width: "100%",
              maxWidth: "650px",
              height: "auto",
              display: "block",
              margin: "0 auto 18px auto",
            }}
          />

          {!isConnected ? (
            <img
              src={walletConnectButton}
              alt="Connect Wallet"
              onClick={handleConnect}
              style={smallImageButtonStyle}
              onMouseOver={handleImageHover}
              onMouseOut={handleImageOut}
            />
          ) : (
            <>
              <p
                style={{
                  ...nsimFont,
                  color: streakColor,
                  fontSize: "13pt",
                  wordBreak: "break-all",
                  margin: "0 auto 12px auto",
                  maxWidth: "90%",
                }}
              >
                WALLET: {address}
              </p>

              <img
                src={walletDisconnectButton}
                alt="Disconnect Wallet"
                onClick={() => disconnect()}
                style={smallImageButtonStyle}
                onMouseOver={handleImageHover}
                onMouseOut={handleImageOut}
              />

              <div
                style={{
                  ...nsimFont,
                  color: streakColor,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "18px",
                  marginTop: "18px",
                  marginBottom: "18px",
                  flexWrap: "wrap",
                  textShadow: "1px 1px 0 #ffffff",
                }}
              >
                <span style={{ fontSize: "26pt" }}>CURRENT STREAK</span>

                <span
                  style={{
                    fontSize: "22pt",
                    fontWeight: 900,
                  }}
                >
                  {streak?.toString() ?? "0"} DAYS
                </span>
              </div>

              {!checkedInToday ? (
                <img
                  src={checkInButton}
                  alt="Check In"
                  onClick={!isPending ? handleCheckIn : undefined}
                  style={{
                    ...imageButtonStyle,
                    opacity: isPending ? 0.7 : 1,
                    cursor: isPending ? "wait" : "pointer",
                  }}
                  onMouseOver={handleImageHover}
                  onMouseOut={handleImageOut}
                />
              ) : (
                <p
                  style={{
                    ...nsimFont,
                    fontSize: "22pt",
                    color: streakColor,
                    marginTop: "18px",
                    textShadow: "1px 1px 0 #ffffff",
                  }}
                >
                  ALREADY CHECKED IN TODAY
                </p>
              )}

              {checkedInToday && (
                <p
                  style={{
                    ...nsimFont,
                    fontSize: "18pt",
                    color: streakColor,
                    textShadow: "1px 1px 0 #ffffff",
                  }}
                >
                  NEXT CHECK-IN AVAILABLE IN {hoursUntilNext}h{" "}
                  {minutesUntilNext}m
                </p>
              )}

              {txHash && (
                <p
                  style={{
                    ...nsimFont,
                    fontSize: "13pt",
                  }}
                >
                  Tx:{" "}
                  <a
                    href={`https://testnet.monadscan.com/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View on MonadScan
                  </a>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <StreakApp />
      </QueryClientProvider>
    </WagmiProvider>
  );
}