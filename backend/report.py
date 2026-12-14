from groq import Groq
from dotenv import load_dotenv
from typing import Dict, Any
import os

load_dotenv()


class ReportGenerator:
    """Generate post-simulation reports using Groq API with LLaMA 3"""

    def __init__(self, api_key: str):
        self.client = Groq(api_key=api_key)

    def generate_report(
        self,
        simulation_dict: Dict[str, Any],
        player_performance: Dict[str, Any],
        alert_history: list,
    ) -> Dict[str, Any]:
        """Generate a comprehensive post-simulation report"""

        # Collect simulation details
        scenario = simulation_dict.get("scenario", "Unknown")
        attack_sequence = simulation_data.get("attack_sequence", [])
        mttd = player_performance.get("mttd", 0)
        mttr = player_performance.get("mttr", 0)

        # Extract defense actions and successes
        successful_defenses = []
        missed_attacks = []

        for step in attack_sequence:
            if "defense_action" in step:
                successful_defenses.append(step["defense_action"])
            if step.get("status") == "pending":
                missed_attacks.append(step["techniques"])

        # Build the prompt for LLaMA 3
        prompt = f"""You are a cybersecurity training expert. Analyze this cybersecurity simulation and generate a comprehensive report.

SIMULATION DETAILS:
- Scenario: {scenario}
- Attack Techniques Used: {[step.get('techniques', []) for step in attack_sequence]}
- Simulation Duration: calculated based on MTTD/MTTR

PLAYER PERFORMANCE:
- Mean Time To Detect (MTTD): {mttd} seconds
- Mean Time To Respond (MTTR): {mttr} seconds

PLAYER ACTIONS:
- Successful Defenses: {', '.join(successful_defenses) if successful_defenses else 'None'}
- Missed Attacks: {', '.join(missed_attacks) if missed_attacks else 'None'}

ALERT HISTORY:
{chr(10).join(f"- {alert['type']} ({alert['severity']}, {alert.get('status', 'active')})" for alert in alert_history[-5:])}

Generate a structured report with the following sections:

1. SIMULATION SUMMARY
2. ATTACK ANALYSIS
3. PLAYER ANALYSIS
   - What the player did right
   - What the player missed
   - Deflection from MITRE ATT&CK framework
4. RISK ASSESSMENT
5. RECOMMENDATIONS

Provide specific, actionable recommendations based on the player's performance and the attack techniques used. Focus on practical improvements for SOC analysts."""

        try:
            response = self.client.chat.completions.create(
                model="llama3-8b-8192",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a cybersecurity training expert who provides detailed, actionable feedback on defense simulations."
                    },
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=2000,
            )

            full_response = response.choices[0].message.content

            # Parse markdown sections
            sections = self._parse_markdown_sections(full_response)

            return {
                "summary": sections.get("SIMULATION SUMMARY", "No summary available"),
                "attack_analysis": sections.get("ATTACK ANALYSIS", "No analysis available"),
                "performance_analysis": sections.get("PLAYER ANALYSIS", "No performance analysis available"),
                "risk_assessment": sections.get("RISK ASSESSMENT", "No risk assessment available"),
                "recommendations": sections.get("RECOMMENDATIONS", "No recommendations available"),
                "mttd": mttd,
                "mttr": mttr,
                "total_defenses": len(successful_defenses),
                "missed_attacks": len(missed_attacks),
            }

        except Exception as e:
            print(f"Error generating report: {e}")
            # Return fallback report
            return {
                "summary": "Comprehensive post-simulation analysis would be generated here.",
                "player_analysis": "Review the simulation events and your defensive actions.",
                "risk_assessment": "Assess based on alert patterns and missed attacks.",
                "recommendations": "Focus on improving MTTD and MTTR metrics.",
                "mttd": mttd,
                "mttr": mttr,
                "total_defenses": len(successful_defenses),
                "missed_attacks": len(missed_attacks),
                "error": str(e)
            }

    def _parse_markdown_sections(self, text: str) -> Dict[str, str]:
        """Parse markdown sections from the report"""
        sections = {}
        current_section = None
        current_content = []

        for line in text.split('\n'):
            if line.strip().startswith('## ') or line.strip().startswith('### '):
                # Save previous section
                if current_section:
                    sections[current_section] = '\n'.join(current_content).strip()
                # Start new section
                current_section = line.strip()[3:].strip()
                current_content = []
            else:
                if current_section:
                    current_content.append(line)

        # Save last section
        if current_section:
            sections[current_section] = '\n'.join(current_content).strip()

        return sections